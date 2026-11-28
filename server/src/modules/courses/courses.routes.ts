import { Router } from 'express'
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  archiveCourse,
  toggleCoursePublish,
} from './courses.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import { courseSchema } from '@careercatch/shared-types'

export const coursesRouter = Router()

// Public routes
coursesRouter.get('/', listCourses)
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
