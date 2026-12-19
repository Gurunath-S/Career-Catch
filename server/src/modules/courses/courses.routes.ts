import { Router } from 'express'
import {
  listCourses,
  getCourse,
  getCourseAdmin,
  createCourse,
  updateCourse,
  deleteCourse,
  archiveCourse,
  toggleCoursePublish,
  createBatch,
  updateBatch,
  deleteBatch,
  createSession,
  updateSession,
  deleteSession,
  markSessionRecorded,
} from './courses.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import {
  courseSchema,
  courseBatchSchema,
  classSessionSchema,
  markSessionRecordedSchema,
} from '@careercatch/shared-types'

export const coursesRouter = Router()

// Public routes
coursesRouter.get('/', listCourses)
coursesRouter.get(
  '/:id/admin',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  getCourseAdmin
)
coursesRouter.get('/:idOrSlug', getCourse)

// Protected Admin routes with CSRF validation
coursesRouter.post(
  '/',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(courseSchema),
  createCourse
)
coursesRouter.put(
  '/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(courseSchema),
  updateCourse
)
coursesRouter.delete(
  '/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  deleteCourse
)
coursesRouter.patch(
  '/:id/archive',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  archiveCourse
)
coursesRouter.patch(
  '/:id/publish',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  toggleCoursePublish
)

// Batch management
coursesRouter.post(
  '/:courseId/batches',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(courseBatchSchema),
  createBatch
)
coursesRouter.put(
  '/:courseId/batches/:batchId',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(courseBatchSchema.partial()),
  updateBatch
)
coursesRouter.delete(
  '/:courseId/batches/:batchId',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  deleteBatch
)

// Class session management
coursesRouter.post(
  '/:courseId/sessions',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(classSessionSchema),
  createSession
)
coursesRouter.put(
  '/:courseId/sessions/:sessionId',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(classSessionSchema.partial()),
  updateSession
)
coursesRouter.delete(
  '/:courseId/sessions/:sessionId',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  deleteSession
)
coursesRouter.patch(
  '/:courseId/sessions/:sessionId/mark-recorded',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(markSessionRecordedSchema),
  markSessionRecorded
)
