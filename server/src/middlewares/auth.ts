import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config, isAllowedOrigin } from '../config/env'
import { ApiError } from '../utils/apiError'
import { Role } from '@careercatch/shared-types'

export interface AuthRequest<
  P = any,
  ResBody = any,
  ReqBody = any,
  ReqQuery = any
> extends Request<P, ResBody, ReqBody, ReqQuery> {
  user?: {
    id: string
    email: string
    name: string
    role: Role
  }
}

function executeAuth(
  audience: 'admin' | 'student',
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  let token: string | undefined
  let isWrongAudienceCookie = false

  // 1. Bearer header (highest precedence for non-browser tooling & automated tests)
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1]
  }

  // 2. Cookie selection based on the route's required audience
  if (!token && req.cookies) {
    if (audience === 'student') {
      token = req.cookies.careercatch_student_session
      // If student cookie is absent but admin cookie is presented, inspect for boundary enforcement
      if (!token && req.cookies.careercatch_admin_session) {
        token = req.cookies.careercatch_admin_session
        isWrongAudienceCookie = true
      }
    } else {
      token = req.cookies.careercatch_admin_session
      // If admin cookie is absent but student cookie is presented, inspect for boundary enforcement
      if (!token && req.cookies.careercatch_student_session) {
        token = req.cookies.careercatch_student_session
        isWrongAudienceCookie = true
      }
    }
  }

  if (!token) {
    return next(ApiError.unauthorized(`Authentication required (${audience} session missing)`))
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      id: string
      email: string
      name: string
      role: Role
    }

    // Strict identity & role isolation
    if (audience === 'student' && decoded.role !== 'STUDENT') {
      return next(ApiError.forbidden('Administrative identities cannot access student self-service routes'))
    }
    if (audience === 'admin' && decoded.role === 'STUDENT') {
      return next(ApiError.forbidden('Student identities cannot access administrative management routes'))
    }

    if (isWrongAudienceCookie) {
      return next(ApiError.forbidden(`Cross-boundary access denied: ${audience} route cannot be accessed using this session`))
    }

    req.user = decoded
    next()
  } catch {
    return next(ApiError.unauthorized('Invalid or expired authentication session'))
  }
}

/**
 * Parameterized authentication middleware supporting explicit audience isolation ('admin' | 'student').
 * Defaults to 'admin' when invoked as authenticate().
 */
export function authenticate(audience: 'admin' | 'student' = 'admin') {
  return (req: Request, res: Response, next: NextFunction) => {
    executeAuth(audience, req as AuthRequest, res, next)
  }
}

export function requireRole(...roles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized())
    }
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to access this resource'))
    }
    next()
  }
}

/**
 * Lightweight CSRF and Origin protection for state-changing administrative operations.
 * Enforces X-Requested-With: XMLHttpRequest header and validates request Origin against CORS allowlist.
 */
export function requireAdminCsrf(req: Request, res: Response, next: NextFunction) {
  // Only enforce on state-changing methods
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    // 1. Enforce X-Requested-With: XMLHttpRequest custom header
    const requestedWith = req.headers['x-requested-with']
    if (!requestedWith || requestedWith !== 'XMLHttpRequest') {
      return next(
        ApiError.forbidden('CSRF Protection: Missing or invalid X-Requested-With header on state-changing admin request')
      )
    }

    // 2. Validate Origin against configured CORS allowlist
    const origin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : undefined)
    if (origin) {
      if (!isAllowedOrigin(origin)) {
        return next(
          ApiError.forbidden(`CSRF Protection: Request origin '${origin}' is not in the approved CORS allowlist`)
        )
      }
    }
  }
  next()
}
