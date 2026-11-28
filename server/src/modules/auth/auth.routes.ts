import { Router } from 'express'
import {
  adminLogin,
  adminLogout,
  getAdminMe,
  studentLogin,
  studentRegister,
  studentLogout,
  getMe,
  checkEmail,
  googleSso,
  sendStudentOtp,
  verifyStudentOtp,
} from './auth.controller'
import { validateRequest } from '../../middlewares/validate'
import { authenticate } from '../../middlewares/auth'
import { loginSchema, registerStudentSchema } from '@careercatch/shared-types'

export const authRouter = Router()

authRouter.post('/admin/login', validateRequest(loginSchema), adminLogin)
authRouter.post('/admin/logout', authenticate('admin'), adminLogout)
authRouter.get('/admin/me', authenticate('admin'), getAdminMe)

authRouter.post('/student/login', validateRequest(loginSchema), studentLogin)
authRouter.post('/student/register', validateRequest(registerStudentSchema), studentRegister)
authRouter.post('/student/logout', studentLogout)
authRouter.post('/student/check-email', checkEmail)
authRouter.post('/student/send-otp', sendStudentOtp)
authRouter.post('/student/verify-otp', verifyStudentOtp)
authRouter.post('/student/google-sso', googleSso)
authRouter.get('/me', authenticate('student'), getMe)


