# Live-Cohort & Auto-Recorded Courses Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adapt CareerCatch from short pre-recorded courses into a paid multi-month to 1-year live-cohort & auto-recorded replay course platform (plus recorded-only courses), without implementing the live-streaming room itself.

**Architecture:** Extend `Course` with `deliveryMode`, `durationMonths`, and `scheduleSummary`, add relational `CourseBatch` and `ClassSession` tables in Prisma, link `Enrollment.batchId`, enforce server-side paid gating on non-preview `recordingUrl`s and `/courses/[slug]/learn`, and update the Admin editor, public catalog/detail/checkout, Student Dashboard, and `CourseLearnPlayer`.

**Tech Stack:** TypeScript, Zod (`@careercatch/shared-types`), Express + Prisma + PostgreSQL (`@careercatch/server`), Next.js App Router + React (`@careercatch/website`), Vite + React + TanStack Query (`@careercatch/admin`).

**Spec:** [2026-12-18-live-cohort-courses-design.md](file:///home/guru/Documents/IBT-TECH/on-going/Career%20Catch/career-catch/docs/superpowers/specs/2026-12-18-live-cohort-courses-design.md)

## Global Constraints
- **No live-streaming engine:** Do NOT implement WebRTC, RTMP, HLS live ingestion, video conferencing SDKs, or live chat; live classroom UI must be a clean placeholder showing session metadata and `streamRoomRef`.
- **Paid gating (Option A):** Redact `recordingUrl`, `streamRoomRef`, and `notesUrl` on public `GET /api/v1/courses/:idOrSlug` when `isFreePreview === false`; `/courses/[slug]/learn` must verify active (`CONFIRMED` or `COMPLETED`) enrollment via `GET /api/v1/students/courses/:idOrSlug/workspace`.
- **One active enrollment per course:** Keep at most one active (`PENDING`, `CONFIRMED`, `COMPLETED`) enrollment per `(email, courseId)`, allowing re-enrollment only after `CANCELLED` or `REFUNDED`.
- **Capacity & open batches:** Enforce `CourseBatch.capacity` when non-null across `PENDING`, `CONFIRMED`, and `COMPLETED` enrollments; reject public enrollment into `LIVE` courses with no open non-full batch.
- **Backward compatibility:** Preserve `Course.syllabus` JSON fallback when `sessions` is empty and keep `COURSES` offline fallback constants working cleanly.

## Review Focus
1. **Unpaid visitor opening `/courses/[slug]/learn` or inspecting `GET /api/v1/courses/:slug`:** Must not receive paid `recordingUrl` values; `/learn` renders an Enrollment Required gate with Sign-In / Checkout actions.
2. **Mid-batch enrollment into an `ONGOING` cohort:** Student paying partway through immediately sees all `RECORDED` classes of that batch unlocked in `workspace` + `CourseLearnPlayer` alongside remaining `UPCOMING` live classes.
3. **`LIVE` course with full or closed batches:** Public `enrollInCourse` returns `400`, `CourseDetailClient` shows "Batch Full" / "Next Cohort Opening Soon" counseling CTA instead of broken checkout.
4. **Legacy enrollment with `batchId = null` on a `LIVE` course:** `workspace` and `upcoming-classes` fall back to the course's active batch sessions or course-level sessions without throwing or returning empty arrays.
5. **Concurrent/admin enrollment & batch transfer:** `adminEnrollStudent` runs inside the existing `Serializable` transaction with optional `batchId` and capacity check; admins can reassign `batchId` or mark a live session as `RECORDED` with one action.

---

### Task 1: Shared Types & Zod Schemas (`@careercatch/shared-types`)

**Files:**
- Modify: `packages/shared-types/src/models.ts`
- Modify: `packages/shared-types/src/validations.ts`

**Interfaces:**
- Produces:
  - `CourseDeliveryMode = 'LIVE' | 'RECORDED'`
  - `BatchStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'`
  - `ClassSessionStatus = 'UPCOMING' | 'LIVE_NOW' | 'RECORDED' | 'CANCELLED'`
  - `CourseBatch`, `ClassSession`, extended `Course`, `Enrollment` summary fields
  - `courseBatchSchema`, `classSessionSchema`, `markSessionRecordedSchema`, extended `courseSchema`

- [ ] **Step 1:** Add `CourseDeliveryMode`, `BatchStatus`, `ClassSessionStatus`, `CourseBatch`, and `ClassSession` interfaces to `packages/shared-types/src/models.ts`, and extend `Course` (`deliveryMode`, `durationMonths`, `scheduleSummary`, `batches`, `sessions`, `enrolledCount` / session counts) and export `Enrollment` helper types.
- [ ] **Step 2:** Extend `courseSchema` in `packages/shared-types/src/validations.ts` with `deliveryMode`, `durationMonths`, `scheduleSummary`, and add `courseBatchSchema`, `classSessionSchema`, and `markSessionRecordedSchema`.
- [ ] **Step 3:** Verify typecheck: `npm run typecheck -w @careercatch/shared-types`.

---

### Task 2: Database Schema, Migration & Seed Data (`@careercatch/server`)

**Files:**
- Modify: `server/prisma/schema.prisma`
- Modify: `server/prisma/seed.ts`

**Interfaces:**
- Consumes: Task 1 enum values (`LIVE`, `RECORDED`, `UPCOMING`, `ONGOING`, `COMPLETED`, `CANCELLED`, `LIVE_NOW`)
- Produces: Prisma models `CourseBatch`, `ClassSession`, updated `Course` & `Enrollment`, generated Prisma client, migrated PostgreSQL DB, idempotent seed data with `LIVE` 6–12 month cohorts (ongoing + upcoming batches, auto-recorded past sessions, upcoming live sessions), `RECORDED` courses, and a demo student account (`student@careercatch.in`).

- [ ] **Step 1:** Update `server/prisma/schema.prisma` with `CourseDeliveryMode`, `BatchStatus`, `ClassSessionStatus`, `Course` fields, `CourseBatch`, `ClassSession`, and `Enrollment.batchId`.
- [ ] **Step 2:** Run `cd server && npx prisma migrate dev --name add_live_cohort_batches_and_sessions` and `npx prisma generate`.
- [ ] **Step 3:** Update `server/prisma/seed.ts` so seeded courses reflect 6–12 month `LIVE` cohorts (with realistic ongoing + upcoming `CourseBatch` cohorts and `RECORDED` + `UPCOMING` `ClassSession`s) plus `RECORDED` self-paced courses, and upsert demo student `student@careercatch.in` (`Student@2026`) with an active `CONFIRMED` batch enrollment.
- [ ] **Step 4:** Run `cd server && npm run prisma:seed` and verify seeded counts via Prisma query.

---

### Task 3: Backend Courses, Batches & Sessions API (`@careercatch/server`)

**Files:**
- Modify: `server/src/modules/courses/courses.controller.ts`
- Modify: `server/src/modules/courses/courses.routes.ts`

**Interfaces:**
- Consumes: `CourseBatch`, `ClassSession` Prisma models, `courseSchema`, `courseBatchSchema`, `classSessionSchema`, `markSessionRecordedSchema`
- Produces:
  - `GET /api/v1/courses` (supports `deliveryMode`, returns `batches` with `enrolledCount`, `recordedCount`, `upcomingCount`)
  - `GET /api/v1/courses/:idOrSlug` (returns `batches` with `enrolledCount`, redacted `sessions` for non-preview classes unless admin-authenticated or separate admin route)
  - `GET /api/v1/courses/:id/admin` (authenticated admin unredacted course + batches + sessions)
  - `POST/PUT/DELETE /api/v1/courses/:courseId/batches` (`/:batchId`)
  - `POST/PUT/DELETE /api/v1/courses/:courseId/sessions` (`/:sessionId`)
  - `PATCH /api/v1/courses/:courseId/sessions/:sessionId/mark-recorded`

- [ ] **Step 1:** Update `listCourses`, `getCourse`, `createCourse`, `updateCourse` in `courses.controller.ts` (including public redaction helper `redactPublicSessions`).
- [ ] **Step 2:** Implement `getCourseAdmin`, `createBatch`, `updateBatch`, `deleteBatch`, `createSession`, `updateSession`, `deleteSession`, and `markSessionRecorded` in `courses.controller.ts`.
- [ ] **Step 3:** Register all new routes in `courses.routes.ts` with `authenticate('admin')`, `requireRole(...)`, `requireAdminCsrf`, and `validateRequest(...)`.
- [ ] **Step 4:** Verify `npm run build -w @careercatch/server`.

---

### Task 4: Backend Student Enrollment, Workspace Gating & Upcoming Classes API (`@careercatch/server`)

**Files:**
- Modify: `server/src/modules/students/students.controller.ts`
- Modify: `server/src/modules/students/students.routes.ts`

**Interfaces:**
- Consumes: `CourseBatch`, `ClassSession`, `Enrollment.batchId`
- Produces:
  - `GET /api/v1/students/me/courses` & `/courses` (includes `batch` + `recordedCount`, `upcomingCount`, `nextSession`)
  - `GET /api/v1/students/courses/:idOrSlug/workspace` (authenticated, requires `CONFIRMED` or `COMPLETED` enrollment, returns unredacted `sessions` + `batch` + `enrollment`)
  - `GET /api/v1/students/upcoming-classes` (authenticated, returns upcoming `UPCOMING`/`LIVE_NOW` sessions across active `CONFIRMED` enrollments)
  - `POST /api/v1/students/me/enroll/:courseId` & `/enroll` (batch validation, capacity enforcement, active-enrollment deduplication)
  - `POST /api/v1/students/admin/enroll` & `PATCH /api/v1/students/admin/enrollments/:id/status` (batchId support & capacity validation inside `Serializable` tx)

- [ ] **Step 1:** Implement `resolveEnrollmentBatch` and capacity counting helper in `students.controller.ts`, and update `enrollInCourse` & `adminEnrollStudent` + `updateEnrollmentStatus` + `listEnrollments` + `getStudentById`.
- [ ] **Step 2:** Update `getStudentCourses` and implement `getStudentCourseWorkspace` and `getStudentUpcomingClasses` in `students.controller.ts`.
- [ ] **Step 3:** Wire routes in `students.routes.ts`.
- [ ] **Step 4:** Verify `npm run build -w @careercatch/server` and test API endpoints with curl/node script against live DB.

---

### Task 5: Website Shared Services, Fallback Catalog & Marketing Copy Adaptation (`@careercatch/website`)

**Files:**
- Modify: `client/apps/website/src/lib/constants.ts`
- Modify: `client/apps/website/src/services/api.ts`
- Modify: `client/apps/website/src/components/sections/HeroBanner.tsx`
- Modify: `client/apps/website/src/components/sections/CourseHighlights.tsx`
- Modify: `client/apps/website/src/components/sections/LearningMethodology.tsx`
- Modify: `client/apps/website/src/components/sections/WhyLearnWithUs.tsx`
- Modify: `client/apps/website/src/components/sections/Introduction.tsx`
- Modify: `client/apps/website/src/components/sections/PopularCourses.tsx`
- Modify: `client/apps/website/src/app/(public)/courses/page.tsx`
- Modify: `client/apps/website/src/components/dashboard/StudentExploreCourses.tsx`
- Modify: `client/apps/website/src/components/courses/RoleHorizontalSection.tsx`

**Interfaces:**
- Consumes: Task 3 & 4 API shapes and `Course`, `CourseBatch`, `ClassSession` types
- Produces: Updated `COURSES` + `FAQS` + `METHODOLOGY_STEPS` in `constants.ts`; `apiService.getCourseWorkspace`, `apiService.getUpcomingClasses`, `deliveryMode` filter in `getCoursesPaginated`, `batchId` support in `enrollInCourse`; updated UI badges & copy across homepage and catalog.

- [ ] **Step 1:** Update `constants.ts` (`COURSES`, `FAQS`, `METHODOLOGY_STEPS`) for multi-month/1-year live cohorts + auto-recorded classes + recorded courses.
- [ ] **Step 2:** Update `api.ts` (`deliveryMode` query param, `enrollInCourse(..., batchId)`, `getCourseWorkspace(slug)`, `getUpcomingClasses()`).
- [ ] **Step 3:** Update homepage sections (`HeroBanner`, `Introduction`, `WhyLearnWithUs`, `LearningMethodology`, `CourseHighlights`, `PopularCourses`) and catalog pages (`courses/page.tsx`, `StudentExploreCourses`, `RoleHorizontalSection`) to display `Live + Auto-Recorded` vs `Recorded Course` badges, multi-month durations, next batch date, and format filter pills.

---

### Task 6: Website Course Detail, Checkout, Student Dashboard & Learning Workspace (`@careercatch/website`)

**Files:**
- Modify: `client/apps/website/src/app/(public)/courses/[slug]/CourseDetailClient.tsx`
- Modify: `client/apps/website/src/app/(public)/courses/[slug]/checkout/page.tsx`
- Modify: `client/apps/website/src/components/dashboard/StudentDashboardView.tsx`
- Modify: `client/apps/website/src/components/dashboard/StudentHomeFeed.tsx`
- Modify: `client/apps/website/src/app/(public)/courses/[slug]/learn/page.tsx`
- Modify: `client/apps/website/src/components/player/CourseLearnPlayer.tsx`

**Interfaces:**
- Consumes: Task 5 `apiService` methods (`getCourseWorkspace`, `getUpcomingClasses`, `enrollInCourse`)
- Produces: Batch Picker + Live/Recorded curriculum breakdown on Course Detail, `?batchId=` checkout flow, Upcoming Live Classes feed + batch badges on Student Dashboard/Home, and gated `CourseLearnPlayer` with Recorded Classes video playback + Live Classroom Placeholder view.

- [ ] **Step 1:** Update `CourseDetailClient.tsx` with batch selector (`ONGOING` mid-batch instant archive access vs `UPCOMING` vs `Batch Full` / `Next Cohort Opening Soon`), curriculum session badges (`Recorded Replay` vs `Upcoming Live Class`), and free-preview gating.
- [ ] **Step 2:** Update `checkout/page.tsx` to read/select `batchId`, display selected batch dates & schedule, show immediate past-recordings unlock notice, and pass `batchId` to `enrollInCourse`.
- [ ] **Step 3:** Update `StudentDashboardView.tsx` and `StudentHomeFeed.tsx` with the **Upcoming Live Classes** schedule widget (with *"Live Room — Integration Pending"* placeholder modal/notice) and batch/session counts on enrolled course cards.
- [ ] **Step 4:** Update `courses/[slug]/learn/page.tsx` to call `apiService.getCourseWorkspace(slug)` and render a clean **Enrollment Required** lock screen when unauthenticated or not actively enrolled.
- [ ] **Step 5:** Update `CourseLearnPlayer.tsx` to support `ClassSession` lists (`All`, `Recorded Classes`, `Upcoming Live` tabs), play `RECORDED` classes in the existing HTML5 player, and show the **Live Classroom Placeholder** panel for `UPCOMING`/`LIVE_NOW` classes (with `streamRoomRef` and scheduled time, no live-streaming engine).
- [ ] **Step 6:** Run `npm run build:website`.

---

### Task 7: Admin Panel Course Mode, Batches, Sessions & Enrollment Batch Picker (`@careercatch/admin`)

**Files:**
- Modify: `client/apps/admin/src/services/adminApi.ts`
- Modify: `client/apps/admin/src/features/courses/CoursesList.tsx`
- Modify: `client/apps/admin/src/features/courses/CourseEditor.tsx`
- Modify: `client/apps/admin/src/features/students/AdminEnrollModal.tsx`

**Interfaces:**
- Consumes: Task 3 & 4 admin endpoints
- Produces: Admin API client methods (`getCourseAdmin`, `createBatch`, `updateBatch`, `deleteBatch`, `createSession`, `updateSession`, `deleteSession`, `markSessionRecorded`), UI controls for `deliveryMode`, `durationMonths`, `scheduleSummary`, Batches & Sessions manager with one-click "Mark Recorded", and optional batch selector in `AdminEnrollModal`.

- [ ] **Step 1:** Add admin API client methods and types in `client/apps/admin/src/services/adminApi.ts`.
- [ ] **Step 2:** Update `CoursesList.tsx` to show delivery mode (`LIVE` / `RECORDED`), duration (`12 Months`), and batch/session count badges.
- [ ] **Step 3:** Update `CourseEditor.tsx` to edit `deliveryMode`, `durationMonths`, `scheduleSummary`, and manage `CourseBatch` cohorts + `ClassSession` schedules (including "Mark Recorded" action).
- [ ] **Step 4:** Update `AdminEnrollModal.tsx` to pick an open `batchId` when enrolling into a `LIVE` course.
- [ ] **Step 5:** Run `npm run build:admin` and `npm run lint`.

---

### Task 8: End-to-End Verification

- [ ] **Step 1:** Verify `npm run typecheck -w @careercatch/shared-types`, `npm run build -w @careercatch/server`, `npm run build:website`, `npm run build:admin`, and `npm run lint`.
- [ ] **Step 2:** Run live API smoke checks against the running Express/PostgreSQL server (or ephemeral test script against `createApp()`):
  1. Public `GET /api/v1/courses/:slug` redacts non-preview `recordingUrl` while exposing `isFreePreview` URLs and batch seat counts.
  2. Unauthenticated/un-enrolled `GET /api/v1/students/courses/:slug/workspace` returns `401`/`403`.
  3. Enrolled student (`student@careercatch.in`) receives unredacted `RECORDED` + `UPCOMING` sessions from `workspace` and upcoming classes from `/upcoming-classes`.
  4. Admin `PATCH /api/v1/courses/:courseId/sessions/:sessionId/mark-recorded` transitions an `UPCOMING` session to `RECORDED` with `recordingUrl`.
