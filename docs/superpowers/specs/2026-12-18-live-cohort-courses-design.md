# Design Doc: Live-Cohort & Auto-Recorded Courses Platform Pivot

**Date:** 2026-12-18  
**Status:** Approved (Option A access gating + settled builder calls)

---

## 1. Intent & Why

CareerCatch is pivoting from short, self-paced video courses (e.g., 36–52 hour courses) into a **paid, long-duration course platform** (multi-month to 1-year programs):
- **Primary format (`LIVE`):** Most courses run as scheduled live cohorts lasting months or up to a full year. As each live class finishes, it is automatically recorded and surfaced as a **Recorded Class** inside the course curriculum. Students who pay partway through an active batch immediately unlock all earlier recorded sessions plus all remaining live sessions.
- **Secondary format (`RECORDED`):** Some courses remain purely self-paced recorded programs.
- **Explicit boundary:** We are **not** building the live-streaming engine, media server, WebRTC/HLS room, or real-time chat right now. The user is learning how to build the live-streaming area separately. This change adapts the entire surrounding platform (database, APIs, shared types, admin panel, marketing site, checkout, student dashboard, and learning workspace) and exposes clean relational records and UI placeholders where the live-streaming module will plug in later.

---

## 2. Goals, Non-Goals & Constraints

### Goals
1. Model `LIVE` vs `RECORDED` delivery modes, multi-month / 1-year durations, multiple `CourseBatch` cohorts per live course, and individual `ClassSession` records (`UPCOMING`, `LIVE_NOW`, `RECORDED`, `CANCELLED`).
2. Support mid-batch paid enrollment: selecting an `ONGOING` or `UPCOMING` batch at checkout, and immediately unlocking past `RECORDED` sessions of that batch while queuing remaining `UPCOMING` live sessions.
3. Separate **Recorded Classes** (playable now in the existing HTML5 player) from **Upcoming Live Classes** (scheduled view + clean placeholder hook) in both the Course Detail curriculum and the Student Learning Workspace (`CourseLearnPlayer`).
4. Surface upcoming live class schedules on the Student Dashboard / My Learning views.
5. Allow Admins to configure delivery mode, manage batches, schedule sessions, and mark completed live sessions as `RECORDED` (simulating the future auto-recording hook).
6. Update public landing sections, course cards, filters, and FAQs to reflect paid multi-month / year-long live cohorts and recorded archives.

### Non-Goals
- No WebRTC, RTMP, HLS live-stream ingestion, video conferencing SDK, live chat, or automated media transcoding worker.
- No changes to the authentication system, S3 upload pipeline, or public guest `Event` / `DemoRequest` workflows (those remain intact for public webinars and counseling demos).

### Constraints
- Monorepo stack: `@careercatch/shared-types` (TypeScript + Zod), `@careercatch/server` (Express + Prisma + PostgreSQL), `@careercatch/website` (Next.js App Router), `@careercatch/admin` (Vite + React).
- Preserve backward compatibility with existing `Course.syllabus` JSON and offline fallback `COURSES` in `client/apps/website/src/lib/constants.ts` so pages never crash when the database is unavailable or when a legacy/recorded course relies on `syllabus`.

---

## 3. Approaches Considered

### Approach A: Relational `CourseBatch` + `ClassSession` Models *(Selected)*
Add `deliveryMode`, `durationMonths`, and `scheduleSummary` to `Course`, add dedicated `CourseBatch` and `ClassSession` tables, and link `Enrollment.batchId` optionally to `CourseBatch`.
- **Pros:** Clean relational queries for *"Upcoming Live Classes across enrolled courses"*, first-class batch selection at checkout, and stable `ClassSession` IDs + `streamRoomRef` / `recordingUrl` fields for the future live-streaming platform to update via webhook/API.
- **Cons:** Requires a Prisma migration and updates across server, shared-types, admin, and website.

### Approach B: Flat `Course` + JSON `syllabus`
Store `deliveryMode`, `batchStartDate`, and `scheduleSummary` on `Course` and embed session status/dates inside `Course.syllabus` JSON.
- **Rejected because:** Cannot cleanly support multiple concurrent cohorts per course, awkward to query upcoming schedules across a student's enrollments, and would require rewriting into tables as soon as live streaming is added.

### Approach C: Reuse `Event` Model for Live Classes
- **Rejected because:** `Event` models public one-off guest speaker webinars with free `EventRegistration`, not paid 6–12 month sequential course cohorts.

---

## 4. Detailed Architecture & Data Flow

### 4.1 Database Schema (`server/prisma/schema.prisma`)

New enums:
```prisma
enum CourseDeliveryMode {
  LIVE
  RECORDED
}

enum BatchStatus {
  UPCOMING
  ONGOING
  COMPLETED
  CANCELLED
}

enum ClassSessionStatus {
  UPCOMING
  LIVE_NOW
  RECORDED
  CANCELLED
}
```

Updates to `Course`:
- `deliveryMode CourseDeliveryMode @default(LIVE)`
- `durationMonths Int?` (e.g., `6`, `9`, `12`)
- `scheduleSummary String?` (default cadence, e.g., `"Mon, Wed, Fri · 7:30 PM – 9:00 PM IST"`)
- Relations: `batches CourseBatch[]`, `sessions ClassSession[]`

New model `CourseBatch`:
- `id Int @id @default(autoincrement())`
- `courseId Int` (`@relation(..., onDelete: Cascade)`)
- `name String` (e.g., `"Batch 01 — Jan 2027"`)
- `startDate DateTime`
- `endDate DateTime`
- `scheduleSummary String`
- `capacity Int?`
- `status BatchStatus @default(UPCOMING)`
- `isEnrollmentOpen Boolean @default(true)`
- `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`
- Relations: `sessions ClassSession[]`, `enrollments Enrollment[]`
- Index: `@@index([courseId, status])`

New model `ClassSession`:
- `id Int @id @default(autoincrement())`
- `courseId Int` (`@relation(..., onDelete: Cascade)`)
- `batchId Int?` (`@relation(..., onDelete: Cascade)` — nullable so `RECORDED` courses can store course-level recorded classes without requiring a batch)
- `sessionNumber Int`
- `moduleTitle String`
- `title String`
- `description String? @db.Text`
- `scheduledAt DateTime?`
- `durationMinutes Int @default(90)`
- `status ClassSessionStatus @default(UPCOMING)`
- `isFreePreview Boolean @default(false)`
- `recordingUrl String?`
- `recordedAt DateTime?`
- `streamRoomRef String?` *(hook/identifier slot for the future live-streaming room)*
- `notesUrl String?`
- `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`
- Indexes: `@@index([courseId, batchId, sessionNumber])`, `@@index([scheduledAt])`

Updates to `Enrollment`:
- `batchId Int?`
- `batch CourseBatch? @relation(fields: [batchId], references: [id], onDelete: SetNull)`
- `@@index([email, courseId])`

### 4.2 Shared Types & Validations (`packages/shared-types`)
- Export `CourseDeliveryMode`, `BatchStatus`, `ClassSessionStatus`, `CourseBatch`, `ClassSession` in `models.ts`.
- Extend `Course` with `deliveryMode?: CourseDeliveryMode`, `durationMonths?: number | null`, `scheduleSummary?: string | null`, `batches?: CourseBatch[]`, `sessions?: ClassSession[]`.
- Extend `Enrollment` typing (in website/admin APIs and shared types if present) with `batchId?: number | null` and `batch?: CourseBatch | null`.
- Update `courseSchema` and add `courseBatchSchema` and `classSessionSchema` in `validations.ts`.

### 4.3 Backend API (`server/src/modules/`)

#### Courses Module (`courses.controller.ts` & `courses.routes.ts`)
- `GET /api/v1/courses`:
  - Support optional `deliveryMode` query filter (`LIVE` | `RECORDED`).
  - Include open/active `batches` (non-cancelled, ordered by `startDate asc`) with `enrolledCount` (`PENDING` | `CONFIRMED` | `COMPLETED`), and session counts (`recordedCount`, `upcomingCount`) so catalog cards can display *"Next/Ongoing Batch"* and *"Live + Recorded"* metadata.
- `GET /api/v1/courses/:idOrSlug`:
  - Include `batches` (ordered by `startDate asc`, with `enrolledCount`) and `sessions` (ordered by `sessionNumber asc, scheduledAt asc`), plus `learningPaths`.
  - **Paid Gating Redaction:** On this public endpoint, redact `recordingUrl`, `streamRoomRef`, and `notesUrl` (set to `null`) for any `ClassSession` where `isFreePreview === false`. Public visitors still see session titles, module grouping, dates, durations, and `status`, plus playable `recordingUrl` for `isFreePreview === true` classes.
- `POST /api/v1/courses` & `PUT /api/v1/courses/:id`:
  - Persist `deliveryMode`, `durationMonths`, and `scheduleSummary`.
- Admin Batch & Session management routes (protected by `authenticate('admin')`, `requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR')`, `requireAdminCsrf`):
  - `GET /api/v1/courses/:courseId/admin-sessions` (or return unredacted sessions via an admin-authenticated course detail or query when authenticated as admin, so `CourseEditor` sees real `recordingUrl` / `streamRoomRef` values).
  - `POST /api/v1/courses/:courseId/batches`
  - `PUT /api/v1/courses/:courseId/batches/:batchId`
  - `DELETE /api/v1/courses/:courseId/batches/:batchId`
  - `POST /api/v1/courses/:courseId/sessions`
  - `PUT /api/v1/courses/:courseId/sessions/:sessionId`
  - `DELETE /api/v1/courses/:courseId/sessions/:sessionId`
  - `PATCH /api/v1/courses/:courseId/sessions/:sessionId/mark-recorded` — marks session `RECORDED`, sets `recordedAt = new Date()`, and attaches `recordingUrl` (falling back to a valid demo video URL if omitted during testing).

#### Students Module (`students.controller.ts` & `students.routes.ts`)
- `POST /api/v1/students/courses/:courseId/enroll` (and checkout):
  - Accept optional `batchId`.
  - Enforce one active enrollment (`PENDING`, `CONFIRMED`, `COMPLETED`) per `(email, courseId)`, permitting re-enrollment after `CANCELLED` or `REFUNDED`.
  - For `LIVE` courses: if `batchId` is provided, verify it belongs to `courseId`, has `isEnrollmentOpen === true` and `status IN ('UPCOMING', 'ONGOING')`, and has seats remaining (`capacity == null || enrolledCount < capacity`) inside a transaction. If `batchId` is omitted, auto-select the earliest open non-full `ONGOING` or `UPCOMING` batch; if none exists, reject with `400 Bad Request` (*"No open batch available for enrollment"*).
- `GET /api/v1/students/courses`:
  - Include `batch` on each enrollment along with session counts (`recordedCount`, `upcomingCount`, `nextSession`).
- `GET /api/v1/students/courses/:idOrSlug/workspace` (authenticated student):
  - Verify the student has an active (`CONFIRMED` or `COMPLETED`) enrollment for the requested course; return `403 Forbidden` if not enrolled.
  - Return the course, the student's `enrollment` + `batch`, and the **unredacted** `ClassSession` list (scoped to `enrollment.batchId` if set, or course-level / earliest active batch sessions for legacy `batchId = null` enrollments).
- `GET /api/v1/students/upcoming-classes` (authenticated):
  - Return upcoming `UPCOMING` / `LIVE_NOW` `ClassSession` records across the student's `CONFIRMED` enrollments (matching each enrollment's `batchId`, or course-level/active batch sessions when `batchId` is null), ordered by `scheduledAt asc`.
- Admin Enrollment Updates (`adminEnrollStudent` & `updateEnrollmentStatus` / `AdminEnrollModal`):
  - `POST /api/v1/students/admin/enroll` accepts optional `batchId` (auto-selecting earliest open non-full batch for `LIVE` courses if omitted, and validating capacity if `batchId` is provided).
  - `PATCH /api/v1/students/enrollments/:id` (or `PATCH /api/v1/students/enrollments/:id/status`) allows optional `batchId` reassignment alongside `status`.

### 4.4 Website UI (`client/apps/website`)
- **Marketing & Homepage Copy:**
  - `HeroBanner.tsx`, `CourseHighlights.tsx`, `LearningMethodology.tsx`, `WhyLearnWithUs.tsx`, `Introduction.tsx`, `FAQ.tsx`: update copy from short self-paced courses to **6–12 Month Live Cohort Programs + Automatic Recorded Replays**, explaining both live interactive mentorship and self-paced recorded courses.
- **Catalog & Course Cards (`PopularCourses.tsx`, `courses/page.tsx`, `StudentExploreCourses.tsx`, `RoleHorizontalSection.tsx`):**
  - Display delivery badge (`Live + Auto-Recorded` vs `Recorded Course`), long duration (`12 Months`, `9 Months`, `6 Months`), and batch status/start date.
  - Add format filter (`All`, `Live Classes`, `Recorded`) alongside existing category/level filters.
- **Course Detail Page (`CourseDetailClient.tsx`):**
  - Show delivery mode, duration, schedule cadence, and an interactive **Batch Picker** for `LIVE` courses (showing `ONGOING` batches with *"Joined mid-batch? Unlock X recorded classes immediately"* vs `UPCOMING` batches).
  - Curriculum tabs/list: group by module/month and badge each session as **Recorded Replay** (with preview modal if `isFreePreview`) or **Upcoming Live Class** (date/time + duration). Fallback cleanly to `syllabus` if a course has no `ClassSession` records yet.
- **Checkout Page (`courses/[slug]/checkout/page.tsx`):**
  - Read `?batchId=` (or let user pick/switch batch on checkout), pass `batchId` to `enrollInCourse`, and show batch dates + immediate recorded-archive access note in the order summary.
- **Student Dashboard & My Learning (`StudentDashboardView.tsx`, `StudentHomeFeed.tsx`):**
  - Add an **Upcoming Live Classes** panel showing the next scheduled sessions across enrolled courses, with a **"Live Room (Coming Soon)"** button/placeholder (no streaming built).
  - Show each enrolled course's batch name, delivery mode, and counts (`X Recorded · Y Upcoming Live`).
- **Course Learning Workspace (`CourseLearnPlayer.tsx` & `courses/[slug]/learn/page.tsx`):**
  - **Paid Enrollment Guard:** `/courses/[slug]/learn` fetches `GET /api/v1/students/courses/:slug/workspace`. If the visitor is not logged in or lacks an active (`CONFIRMED` / `COMPLETED`) enrollment, show a clean **"Enrollment Required to Access Classes"** lock screen with a direct button to Sign In or Enroll/Checkout (never rendering unpaid `recordingUrl`s).
  - Derive the curriculum from the authenticated workspace `sessions` (with fallback to `syllabus` only if an enrolled course has zero `ClassSession` records).
  - Provide clean filter/tabs in the playlist sidebar: **All Classes**, **Recorded Classes** (auto-recorded past sessions + recorded-course lessons), and **Upcoming Live**.
  - When a `RECORDED` session is selected: play in the existing HTML5 `<video>` player with progress tracking, notes, bookmarks, and speed controls.
  - When an `UPCOMING` or `LIVE_NOW` session is selected: render a dedicated **Live Class Room Placeholder** card in the main viewport (showing session title, module, instructor, scheduled time, batch name, `streamRoomRef`, and a clear status banner explaining the live streaming room is pending integration and that recordings appear automatically under Recorded Classes once the session concludes).

### 4.5 Admin Panel (`client/apps/admin`)
- **`CoursesList.tsx`:** Display delivery mode pill (`LIVE` / `RECORDED`), duration (`12 Months`), and batch/session summary.
- **`CourseEditor.tsx`:**
  - Add `Delivery Mode` (`LIVE` / `RECORDED`), `Duration (Months)`, and `Default Weekly Schedule`.
  - Add a **Batches & Class Sessions** manager section (available once the course exists / in edit mode) allowing admins to:
    - Create, edit, and delete `CourseBatch` cohorts (name, start/end dates, schedule, capacity, status, enrollment open toggle).
    - Create, edit, delete `ClassSession` items under a batch (or directly on a `RECORDED` course), and trigger **"Mark as Recorded"** with a `recordingUrl` to simulate the future auto-recording pipeline.
- **`AdminEnrollModal.tsx` & Student Enrollments:**
  - Add an optional **Batch** dropdown when enrolling a student into a `LIVE` course.

### 4.6 Seed & Fallback Constants (`server/prisma/seed.ts` & `client/apps/website/src/lib/constants.ts`)
- Update courses to realistic multi-month and 1-year programs (mostly `LIVE` with 1 `ONGOING` batch containing several `RECORDED` past classes + `UPCOMING` future classes, plus 1 `UPCOMING` batch; and 2–3 `RECORDED` self-paced courses).
- Seed a demo student account (`student@careercatch.in` / `Student@2026`) enrolled in a `LIVE` cohort batch so the locked workspace, upcoming classes, and auto-recorded replays can be verified immediately.
- Make `seed.ts` idempotent for batches and sessions.

---

## 5. Decisions Made for the Builder
- **Access gating (User selected Option A):** Enforce paid enrollment gating on non-preview `recordingUrl` values and `/courses/[slug]/learn`, while keeping `isFreePreview: true` sessions playable on the public course detail page.
- **Mid-batch enrollment default:** Enrolling in an `ONGOING` batch unlocks all `RECORDED` sessions in that batch immediately without extra gating.
- **One active enrollment per course:** Keep one active (`PENDING`, `CONFIRMED`, `COMPLETED`) enrollment per `(email, courseId)`, permitting re-enrollment after `CANCELLED` or `REFUNDED` (matching existing `adminEnrollStudent` semantics).
- **Batch capacity & closed batches:** Enforce `CourseBatch.capacity` when non-null across `PENDING`, `CONFIRMED`, and `COMPLETED` enrollments; reject public enrollment for `LIVE` courses with no open non-full batch and show a *"Next Cohort Opening Soon"* counseling CTA on the website.
- **No live-streaming implementation:** Any "Join Live Class" button/view must render a clean UI placeholder + `streamRoomRef` metadata only—no WebRTC/HLS/Socket.io room code.
- **Fallback compatibility:** If `course.sessions` is empty (e.g., offline fallback or legacy course), `CourseDetailClient` and `CourseLearnPlayer` (when enrolled) fall back to the existing `syllabus` structure.
- **Video playback URLs:** Seeded `RECORDED` sessions reuse existing demo/local video paths (`/videos/lecture-1.mp4`, `/videos/lecture-2.mp4`, `/videos/lecture-3.mp4`, or `resolveVideoUrl`) so playback works out of the box.
