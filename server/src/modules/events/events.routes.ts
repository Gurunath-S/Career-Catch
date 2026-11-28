import { Router } from 'express'
import {
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  togglePublish,
  registerForEvent,
} from './events.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import { eventSchema } from '@careercatch/shared-types'

export const eventsRouter = Router()

// Public routes
eventsRouter.get('/', listEvents)
eventsRouter.get('/:id', getEvent)

// Authenticated Student route
eventsRouter.post('/:id/register', authenticate('student'), registerForEvent)

// Protected Admin routes with CSRF validation
eventsRouter.post(
  '/',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(eventSchema),
  createEvent
)
eventsRouter.put(
  '/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(eventSchema),
  updateEvent
)
eventsRouter.delete(
  '/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  deleteEvent
)
eventsRouter.patch(
  '/:id/publish',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  togglePublish
)
