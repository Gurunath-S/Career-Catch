/**
 * Feature toggle for running the public website as an info-only showcase.
 *
 * When true:
 * - Hides student login, signup, profile, notifications, dashboard, cart,
 *   checkout, order tracking, and enroll/buy CTAs on the public website.
 * - Keeps all public detail pages (courses, syllabus, batches, store products,
 *   mentors, projects, blogs, contact/enquiry) viewable.
 * - Leaves the Admin app completely unaffected so admins can still manage data.
 *
 * Set to false to re-enable the full student portal, enrollment, and store checkout.
 */
export const IS_INFO_ONLY_MODE = true
