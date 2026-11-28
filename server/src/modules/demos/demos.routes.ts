import { Router } from 'express'
import {
  submitDemoRequest,
  listDemoRequests,
  updateDemoStatus,
} from './demos.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import { demoRequestSchema, demoRequestStatusUpdateSchema } from '@careercatch/shared-types'

export const demosRouter = Router()

// Public submission
demosRouter.post('/', validateRequest(demoRequestSchema), submitDemoRequest)

// Admin management with CSRF protection
demosRouter.get('/', authenticate('admin'), requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'), listDemoRequests)
demosRouter.patch(
  '/:id/status',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(demoRequestStatusUpdateSchema),
  updateDemoStatus
)
