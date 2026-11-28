import { Router } from 'express'
import { listAuditLogs } from './audit.controller'
import { authenticate, requireRole } from '../../middlewares/auth'

export const auditRouter = Router()

auditRouter.get('/', authenticate('admin'), requireRole('SUPER_ADMIN', 'ADMIN'), listAuditLogs)
