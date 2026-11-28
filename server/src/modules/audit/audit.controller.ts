import { Request, Response, NextFunction } from 'express'
import { prisma } from '../../config/db'
import { paginatedResponse } from '../../utils/apiResponse'

export async function listAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = '1', limit = '25', entity, action, search } = req.query
    const pageNum = Math.max(1, parseInt(page as string, 10))
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)))

    const andConditions: any[] = []

    if (entity && typeof entity === 'string' && entity !== 'ALL') {
      andConditions.push({ entity: { equals: entity, mode: 'insensitive' } })
    }
    if (action && typeof action === 'string' && action !== 'ALL') {
      andConditions.push({ action: { equals: action, mode: 'insensitive' } })
    }
    if (search && typeof search === 'string' && search.trim()) {
      const s = search.trim()
      andConditions.push({
        OR: [
          { actorEmail: { contains: s, mode: 'insensitive' } },
          { action: { contains: s, mode: 'insensitive' } },
          { entity: { contains: s, mode: 'insensitive' } },
          { entityId: { contains: s, mode: 'insensitive' } },
        ],
      })
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {}

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
    ])

    return paginatedResponse(res, logs, pageNum, limitNum, total)
  } catch (error) {
    next(error)
  }
}
