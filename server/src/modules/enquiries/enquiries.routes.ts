import { Router } from 'express'
import { submitEnquiry, listEnquiries, updateEnquiry } from './enquiries.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import { enquirySchema, enquiryUpdateSchema } from '@careercatch/shared-types'

export const enquiriesRouter = Router()

// Public form submission
enquiriesRouter.post('/', validateRequest(enquirySchema), submitEnquiry)

// Protected Admin lead management with CSRF protection
enquiriesRouter.get('/', authenticate('admin'), requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'), listEnquiries)
enquiriesRouter.patch(
  '/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(enquiryUpdateSchema),
  updateEnquiry
)
