import { Request, Response, NextFunction } from 'express'
import { prisma } from '../../config/db'
import { successResponse, paginatedResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { AuthRequest } from '../../middlewares/auth'
import { logAuditEvent } from '../audit/audit.service'

export async function listCourses(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      category,
      search,
      topic,
      level,
      certificateType,
      sortBy,
      publishedOnly,
      archived,
      page = '1',
      limit = '12',
    } = req.query

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 12))

    const andConditions: Record<string, unknown>[] = []

    if (publishedOnly !== 'false') {
      andConditions.push({ isPublished: true, isArchived: false })
    } else {
      if (archived === 'true') {
        andConditions.push({ isArchived: true })
      } else if (archived === 'false') {
        andConditions.push({ isArchived: false })
      }
    }
    if (category && typeof category === 'string' && category !== 'ALL' && category !== 'All') {
      if (category.toLowerCase() === 'cloud') {
        andConditions.push({
          OR: [
            { category: { contains: 'Cloud', mode: 'insensitive' } },
            { category: { contains: 'DevOps', mode: 'insensitive' } },
          ],
        })
      } else {
        andConditions.push({ category: { contains: category, mode: 'insensitive' } })
      }
    }
    if (level && typeof level === 'string' && level !== 'All') {
      andConditions.push({ level: level.toUpperCase() })
    }
    if (certificateType && typeof certificateType === 'string' && certificateType !== 'All') {
      andConditions.push({ certificateType: { equals: certificateType, mode: 'insensitive' } })
    }
    if (topic && typeof topic === 'string' && topic.trim()) {
      const t = topic.trim()
      const skillVariants = Array.from(
        new Set([
          t,
          t.toLowerCase(),
          t.toUpperCase(),
          t.replace(/\b\w/g, (ch) => ch.toUpperCase()),
        ])
      )
      andConditions.push({
        OR: [
          { title: { contains: t, mode: 'insensitive' } },
          { category: { contains: t, mode: 'insensitive' } },
          { description: { contains: t, mode: 'insensitive' } },
          { skills: { hasSome: skillVariants } },
        ],
      })
    }
    if (search && typeof search === 'string' && search.trim()) {
      const s = search.trim()
      const searchSkillVariants = Array.from(
        new Set([
          s,
          s.toLowerCase(),
          s.toUpperCase(),
          s.replace(/\b\w/g, (ch) => ch.toUpperCase()),
        ])
      )
      andConditions.push({
        OR: [
          { title: { contains: s, mode: 'insensitive' } },
          { slug: { contains: s, mode: 'insensitive' } },
          { description: { contains: s, mode: 'insensitive' } },
          { instructor: { contains: s, mode: 'insensitive' } },
          { category: { contains: s, mode: 'insensitive' } },
          { skills: { hasSome: searchSkillVariants } },
        ],
      })
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {}

    let orderBy: Record<string, 'asc' | 'desc'>[] = [{ rating: 'desc' }, { id: 'asc' }]
    if (sortBy === 'popular') {
      orderBy = [{ reviews: 'desc' }, { rating: 'desc' }, { id: 'asc' }]
    } else if (sortBy === 'rating') {
      orderBy = [{ rating: 'desc' }, { reviews: 'desc' }, { id: 'asc' }]
    } else if (sortBy === 'newest') {
      orderBy = [{ createdAt: 'desc' }, { id: 'desc' }]
    }

    const [total, courses] = await Promise.all([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy,
      }),
    ])

    return paginatedResponse(res, courses, pageNum, limitNum, total)
  } catch (error) {
    next(error)
  }
}

export async function getCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const idOrSlug = String(req.params.idOrSlug)

    const isNumeric = /^\d+$/.test(idOrSlug)
    const course = await prisma.course.findFirst({
      where: isNumeric ? { id: parseInt(idOrSlug, 10) } : { slug: idOrSlug },
      include: {
        learningPaths: {
          include: { learningPath: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    })

    if (!course) {
      throw ApiError.notFound('Course not found')
    }

    return successResponse(res, course)
  } catch (error) {
    next(error)
  }
}

export async function createCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = req.body

    const existing = await prisma.course.findUnique({ where: { slug: data.slug } })
    if (existing) {
      throw ApiError.conflict('A course with this slug already exists')
    }

    const course = await prisma.course.create({
      data: {
        title: data.title,
        slug: data.slug,
        description: data.description || null,
        category: data.category,
        instructor: data.instructor,
        instructorAvatar: data.instructorAvatar || null,
        thumbnail: data.thumbnail || null,
        partner: data.partner || null,
        certificateType: data.certificateType || null,
        skills: Array.isArray(data.skills) ? data.skills : [],
        rating: data.rating !== undefined ? Number(data.rating) : 0,
        reviews: data.reviews !== undefined ? Number(data.reviews) : 0,
        duration: data.duration,
        level: data.level ? (String(data.level).toUpperCase() as any) : 'BEGINNER',
        price: Number(data.price),
        originalPrice: Number(data.originalPrice),
        isPublished: Boolean(data.isPublished),
        isArchived: Boolean(data.isArchived) || false,
        syllabus: data.syllabus || null,
      },
    })

    logAuditEvent({
      action: 'COURSE_CREATED',
      entity: 'Course',
      entityId: course.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { title: course.title, slug: course.slug },
    })

    return successResponse(res, course, 'Course created successfully', 201)
  } catch (error) {
    next(error)
  }
}

export async function updateCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid course ID')

    const data = req.body

    const updated = await prisma.course.update({
      where: { id },
      data: {
        title: data.title,
        slug: data.slug,
        description: data.description,
        category: data.category,
        instructor: data.instructor,
        instructorAvatar: data.instructorAvatar,
        thumbnail: data.thumbnail,
        partner: data.partner,
        certificateType: data.certificateType,
        skills: Array.isArray(data.skills) ? data.skills : undefined,
        rating: data.rating !== undefined ? Number(data.rating) : undefined,
        reviews: data.reviews !== undefined ? Number(data.reviews) : undefined,
        duration: data.duration,
        level: data.level ? (String(data.level).toUpperCase() as any) : undefined,
        price: data.price !== undefined ? Number(data.price) : undefined,
        originalPrice: data.originalPrice !== undefined ? Number(data.originalPrice) : undefined,
        isPublished: data.isPublished !== undefined ? Boolean(data.isPublished) : undefined,
        isArchived: data.isArchived !== undefined ? Boolean(data.isArchived) : undefined,
        syllabus: data.syllabus !== undefined ? data.syllabus : undefined,
      },
    })

    logAuditEvent({
      action: 'COURSE_UPDATED',
      entity: 'Course',
      entityId: updated.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { title: updated.title },
    })

    return successResponse(res, updated, 'Course updated successfully')
  } catch (error) {
    next(error)
  }
}

export async function deleteCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid course ID')

    const [enrollmentsCount, learningPathsCount] = await Promise.all([
      prisma.enrollment.count({ where: { courseId: id } }),
      prisma.learningPathCourse.count({ where: { courseId: id } }),
    ])

    if (enrollmentsCount > 0 || learningPathsCount > 0) {
      throw ApiError.conflict(
        `Cannot delete course: it is associated with ${enrollmentsCount} student enrollment(s) and ${learningPathsCount} learning path(s). Please archive the course instead to preserve student access.`
      )
    }

    await prisma.course.delete({ where: { id } })

    logAuditEvent({
      action: 'COURSE_DELETED',
      entity: 'Course',
      entityId: id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
    })
    return successResponse(res, { id }, 'Course deleted successfully')
  } catch (error) {
    next(error)
  }
}

export async function archiveCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid course ID')
    const { isArchived = true } = req.body

    const course = await prisma.course.findUnique({ where: { id } })
    if (!course) throw ApiError.notFound('Course not found')

    const shouldArchive = Boolean(isArchived)

    const updated = await prisma.course.update({
      where: { id },
      data: {
        isArchived: shouldArchive,
        // When archiving, ensure it is pulled from public publishing
        isPublished: shouldArchive ? false : course.isPublished,
      },
    })

    logAuditEvent({
      action: shouldArchive ? 'COURSE_ARCHIVED' : 'COURSE_UNARCHIVED',
      entity: 'Course',
      entityId: updated.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { title: updated.title, isArchived: shouldArchive },
    })

    return successResponse(
      res,
      updated,
      shouldArchive ? 'Course archived successfully' : 'Course unarchived successfully'
    )
  } catch (error) {
    next(error)
  }
}

export async function toggleCoursePublish(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid course ID')
    const { isPublished } = req.body

    const course = await prisma.course.findUnique({ where: { id } })
    if (!course) throw ApiError.notFound('Course not found')

    // Cannot publish an archived course without unarchiving it first
    if (isPublished && course.isArchived) {
      throw ApiError.badRequest('Cannot publish an archived course. Please unarchive it first.')
    }

    const updated = await prisma.course.update({
      where: { id },
      data: { isPublished: Boolean(isPublished) },
    })

    logAuditEvent({
      action: isPublished ? 'COURSE_PUBLISHED' : 'COURSE_UNPUBLISHED',
      entity: 'Course',
      entityId: updated.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { title: updated.title, isPublished: Boolean(isPublished) },
    })

    return successResponse(res, updated, 'Course publish status updated')
  } catch (error) {
    next(error)
  }
}
