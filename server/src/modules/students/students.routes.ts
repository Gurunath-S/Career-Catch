import { Router } from 'express'
import {
  getStudentProfile,
  updateStudentProfile,
  getRegisteredEvents,
  registerForEvent,
  getStudentCourses,
  getStudentCourseWorkspace,
  getStudentUpcomingClasses,
  enrollInCourse,
  completeCourse,
  listStudents,
  getStudentById,
  listEnrollments,
  updateEnrollmentStatus,
  adminEnrollStudent,
} from './students.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'

export const studentsRouter = Router()

// Student Self-Service Routes
studentsRouter.get('/me', authenticate('student'), getStudentProfile)
studentsRouter.get('/profile', authenticate('student'), getStudentProfile)
studentsRouter.put('/me/profile', authenticate('student'), updateStudentProfile)
studentsRouter.put('/profile', authenticate('student'), updateStudentProfile)
studentsRouter.get('/me/events', authenticate('student'), getRegisteredEvents)
studentsRouter.post('/events/:eventId/register', authenticate('student'), registerForEvent)
studentsRouter.get('/me/courses', authenticate('student'), getStudentCourses)
studentsRouter.get('/courses', authenticate('student'), getStudentCourses)
studentsRouter.get('/courses/:idOrSlug/workspace', authenticate('student'), getStudentCourseWorkspace)
studentsRouter.get('/upcoming-classes', authenticate('student'), getStudentUpcomingClasses)
studentsRouter.post('/me/enroll/:courseId', authenticate('student'), enrollInCourse)
studentsRouter.post('/me/enroll', authenticate('student'), enrollInCourse)
studentsRouter.post('/enroll', authenticate('student'), enrollInCourse)
studentsRouter.post('/me/courses/:enrollmentId/complete', authenticate('student'), completeCourse)

// Admin Management Routes (specific paths before parameterized /:id)
studentsRouter.get('/admin/enrollments', authenticate('admin'), requireRole('SUPER_ADMIN', 'ADMIN'), listEnrollments)
studentsRouter.patch(
  '/admin/enrollments/:id/status',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  updateEnrollmentStatus
)
studentsRouter.post(
  '/admin/enroll',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  adminEnrollStudent
)
studentsRouter.get('/', authenticate('admin'), requireRole('SUPER_ADMIN', 'ADMIN'), listStudents)
studentsRouter.get('/:id', authenticate('admin'), requireRole('SUPER_ADMIN', 'ADMIN'), getStudentById)
