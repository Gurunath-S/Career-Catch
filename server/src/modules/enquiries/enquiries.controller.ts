import { Request, Response, NextFunction } from 'express'
import { prisma } from '../../config/db'
import { successResponse, paginatedResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { Enquiry } from '@careercatch/shared-types'
import { logAuditEvent } from '../audit/audit.service'
import { AuthRequest } from '../../middlewares/auth'

export async function submitEnquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const { fullName, email, phone, college, currentYear, course, message, source } = req.body

    if (!fullName || !email || !phone) {
      throw ApiError.badRequest('Full Name, Email, and Phone number are required')
    }

    const payload = {
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      college: college ? String(college).trim() : null,
      currentYear: currentYear ? String(currentYear).trim() : null,
      course: course ? String(course).trim() : null,
      message: message ? String(message).trim() : null,
      source: source || 'Course Enquiry Form',
      status: 'NEW' as const,
    }

    const created = await prisma.enquiry.create({ data: payload })
    return successResponse(res, created, 'Course enquiry submitted successfully', 201)
  } catch (error) {
    next(error)
  }
}

export async function listEnquiries(req: Request, res: Response, next: NextFunction) {
  try {
    const { status, search, page = '1', limit = '20' } = req.query
    const pageNum = Math.max(1, parseInt(page as string, 10))
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)))

    const andConditions: any[] = []

    if (status && typeof status === 'string' && status !== 'ALL') {
      andConditions.push({ status })
    }

    if (search && typeof search === 'string' && search.trim()) {
      const s = search.trim()
      andConditions.push({
        OR: [
          { fullName: { contains: s, mode: 'insensitive' } },
          { email: { contains: s, mode: 'insensitive' } },
          { phone: { contains: s, mode: 'insensitive' } },
          { college: { contains: s, mode: 'insensitive' } },
          { course: { contains: s, mode: 'insensitive' } },
        ],
      })
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {}

    const [total, data] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
    ])

    return paginatedResponse(res, data as Enquiry[], pageNum, limitNum, total)
  } catch (error) {
    next(error)
  }
}

export async function updateEnquiry(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid enquiry ID')
    const data = req.body

    const updated = await prisma.enquiry.update({
      where: { id },
      data,
    })

    logAuditEvent({
      action: 'ENQUIRY_UPDATED',
      entity: 'Enquiry',
      entityId: updated.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { status: updated.status, notes: updated.notes },
    })

    return successResponse(res, updated, 'Enquiry updated successfully')
  } catch (error) {
    next(error)
  }
}
