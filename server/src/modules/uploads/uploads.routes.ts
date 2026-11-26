import { Router } from 'express'
import { requestPresignedUrl, directUploadSimulation, streamMedia, getFile } from './uploads.controller'
import { authenticate, requireRole } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import { presignedUrlRequestSchema } from '@careercatch/shared-types'

export const uploadsRouter = Router()

// Public media streaming from S3 with HTTP 206 Range support
uploadsRouter.get('/stream/:key', streamMedia)

// Public asset file serving from S3
uploadsRouter.get('/file/:key', getFile)

// Presigned URL generation (Admin only)
uploadsRouter.post(
  '/presigned-url',
  authenticate,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validateRequest(presignedUrlRequestSchema),
  requestPresignedUrl
)

// Dev/Local direct upload endpoint
uploadsRouter.put('/direct', directUploadSimulation)
