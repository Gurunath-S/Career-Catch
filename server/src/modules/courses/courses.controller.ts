import { Request, Response, NextFunction } from 'express'
import { prisma } from '../../config/db'
import { successResponse, paginatedResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { AuthRequest } from '../../middlewares/auth'
import { logAuditEvent } from '../audit/audit.service'

const ACTIVE_SEAT_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED'] as const

function attachBatchEnrollmentCounts<
  T extends { enrollments?: Array<{ status: string }> }
>(batches: T[]) {
  return batches.map(({ enrollments, ...rest }) => ({
    ...rest,
    enrolledCount: Array.isArray(enrollments) ? enrollments.length : 0,
  }))
}

function redactPublicSessions<
  T extends {
    isFreePreview: boolean
    recordingUrl: string | null
    streamRoomRef: string | null
    notesUrl: string | null
  }
>(sessions: T[]) {
  return sessions.map((session) =>
    session.isFreePreview
      ? session
      : {
          ...session,
          recordingUrl: null,
          streamRoomRef: null,
          notesUrl: null,
        }
  )
}

export async function listCourses(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      category,
      search,
      topic,
      level,
      deliveryMode,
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
    if (
      deliveryMode &&
      typeof deliveryMode === 'string' &&
      ['LIVE', 'RECORDED'].includes(deliveryMode.toUpperCase())
    ) {
      andConditions.push({ deliveryMode: deliveryMode.toUpperCase() })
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

    const [total, rawCourses] = await Promise.all([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy,
        include: {
          batches: {
            where: { status: { not: 'CANCELLED' } },
            orderBy: { startDate: 'asc' },
            include: {
              enrollments: {
                where: { status: { in: [...ACTIVE_SEAT_STATUSES] } },
                select: { status: true },
              },
            },
          },
          sessions: {
            where: { status: { not: 'CANCELLED' } },
            select: { id: true, status: true },
          },
        },
      }),
    ])

    const courses = rawCourses.map(({ batches, sessions, ...rest }) => ({
      ...rest,
      batches: attachBatchEnrollmentCounts(batches),
      recordedCount: sessions.filter((s) => s.status === 'RECORDED').length,
      upcomingCount: sessions.filter((s) => s.status === 'UPCOMING' || s.status === 'LIVE_NOW').length,
    }))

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
        batches: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { startDate: 'asc' },
          include: {
            enrollments: {
              where: { status: { in: [...ACTIVE_SEAT_STATUSES] } },
              select: { status: true },
            },
          },
        },
        sessions: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: [{ sessionNumber: 'asc' }, { scheduledAt: 'asc' }],
        },
        learningPaths: {
          include: { learningPath: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    })

    if (!course) {
      throw ApiError.notFound('Course not found')
    }

    const formatted = {
      ...course,
      batches: attachBatchEnrollmentCounts(course.batches),
      sessions: redactPublicSessions(course.sessions),
      recordedCount: course.sessions.filter((s) => s.status === 'RECORDED').length,
      upcomingCount: course.sessions.filter((s) => s.status === 'UPCOMING' || s.status === 'LIVE_NOW').length,
    }

    return successResponse(res, formatted)
  } catch (error) {
    next(error)
  }
}

export async function getCourseAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params.id), 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid course ID')

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        batches: {
          orderBy: { startDate: 'asc' },
          include: {
            enrollments: {
              where: { status: { in: [...ACTIVE_SEAT_STATUSES] } },
              select: { status: true },
            },
          },
        },
        sessions: {
          orderBy: [{ sessionNumber: 'asc' }, { scheduledAt: 'asc' }],
        },
      },
    })

    if (!course) throw ApiError.notFound('Course not found')

    return successResponse(res, {
      ...course,
      batches: attachBatchEnrollmentCounts(course.batches),
    })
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
        durationMonths: data.durationMonths !== undefined && data.durationMonths !== null ? Number(data.durationMonths) : null,
        deliveryMode: data.deliveryMode ? (String(data.deliveryMode).toUpperCase() as any) : 'LIVE',
        scheduleSummary: data.scheduleSummary || null,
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
        durationMonths: data.durationMonths !== undefined ? (data.durationMonths === null ? null : Number(data.durationMonths)) : undefined,
        deliveryMode: data.deliveryMode ? (String(data.deliveryMode).toUpperCase() as any) : undefined,
        scheduleSummary: data.scheduleSummary !== undefined ? data.scheduleSummary || null : undefined,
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

// ─── BATCHES & CLASS SESSIONS (ADMIN) ─────────────────────────────────────────

export async function createBatch(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    if (isNaN(courseId)) throw ApiError.badRequest('Invalid course ID')

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) throw ApiError.notFound('Course not found')

    const data = req.body
    const batch = await prisma.courseBatch.create({
      data: {
        courseId,
        name: data.name,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        scheduleSummary: data.scheduleSummary,
        capacity: data.capacity !== undefined && data.capacity !== null ? Number(data.capacity) : null,
        status: data.status || 'UPCOMING',
        isEnrollmentOpen: data.isEnrollmentOpen !== undefined ? Boolean(data.isEnrollmentOpen) : true,
      },
    })

    logAuditEvent({
      action: 'BATCH_CREATED',
      entity: 'CourseBatch',
      entityId: batch.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { courseId, name: batch.name, status: batch.status },
    })

    return successResponse(res, { ...batch, enrolledCount: 0 }, 'Batch created successfully', 201)
  } catch (error) {
    next(error)
  }
}

export async function updateBatch(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    const batchId = parseInt(String(req.params.batchId), 10)
    if (isNaN(courseId) || isNaN(batchId)) throw ApiError.badRequest('Invalid course or batch ID')

    const existing = await prisma.courseBatch.findFirst({ where: { id: batchId, courseId } })
    if (!existing) throw ApiError.notFound('Batch not found for this course')

    const data = req.body
    const updated = await prisma.courseBatch.update({
      where: { id: batchId },
      data: {
        name: data.name,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        scheduleSummary: data.scheduleSummary,
        capacity: data.capacity !== undefined ? (data.capacity === null ? null : Number(data.capacity)) : undefined,
        status: data.status,
        isEnrollmentOpen: data.isEnrollmentOpen !== undefined ? Boolean(data.isEnrollmentOpen) : undefined,
      },
      include: {
        enrollments: {
          where: { status: { in: [...ACTIVE_SEAT_STATUSES] } },
          select: { status: true },
        },
      },
    })

    const { enrollments, ...rest } = updated
    return successResponse(
      res,
      { ...rest, enrolledCount: enrollments.length },
      'Batch updated successfully'
    )
  } catch (error) {
    next(error)
  }
}

export async function deleteBatch(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    const batchId = parseInt(String(req.params.batchId), 10)
    if (isNaN(courseId) || isNaN(batchId)) throw ApiError.badRequest('Invalid course or batch ID')

    const existing = await prisma.courseBatch.findFirst({ where: { id: batchId, courseId } })
    if (!existing) throw ApiError.notFound('Batch not found for this course')

    const enrollmentCount = await prisma.enrollment.count({
      where: { batchId, status: { in: [...ACTIVE_SEAT_STATUSES] } },
    })
    if (enrollmentCount > 0) {
      throw ApiError.conflict(
        `Cannot delete batch with ${enrollmentCount} active enrollment(s). Close enrollment or cancel it instead.`
      )
    }

    await prisma.courseBatch.delete({ where: { id: batchId } })
    return successResponse(res, { id: batchId }, 'Batch deleted successfully')
  } catch (error) {
    next(error)
  }
}

export async function createSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    if (isNaN(courseId)) throw ApiError.badRequest('Invalid course ID')

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) throw ApiError.notFound('Course not found')

    const data = req.body
    const batchId = data.batchId ? Number(data.batchId) : null
    if (batchId) {
      const batch = await prisma.courseBatch.findFirst({ where: { id: batchId, courseId } })
      if (!batch) throw ApiError.badRequest('Selected batch does not belong to this course')
    }

    const session = await prisma.classSession.create({
      data: {
        courseId,
        batchId,
        sessionNumber: data.sessionNumber !== undefined ? Number(data.sessionNumber) : 1,
        moduleTitle: data.moduleTitle,
        title: data.title,
        description: data.description || null,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        durationMinutes: data.durationMinutes !== undefined ? Number(data.durationMinutes) : 90,
        status: data.status || (course.deliveryMode === 'RECORDED' ? 'RECORDED' : 'UPCOMING'),
        isFreePreview: Boolean(data.isFreePreview),
        recordingUrl: data.recordingUrl || null,
        recordedAt:
          data.status === 'RECORDED'
            ? data.recordedAt
              ? new Date(data.recordedAt)
              : new Date()
            : null,
        streamRoomRef: data.streamRoomRef || null,
        notesUrl: data.notesUrl || null,
      },
    })

    return successResponse(res, session, 'Class session created successfully', 201)
  } catch (error) {
    next(error)
  }
}

export async function updateSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    const sessionId = parseInt(String(req.params.sessionId), 10)
    if (isNaN(courseId) || isNaN(sessionId)) throw ApiError.badRequest('Invalid ID')

    const existing = await prisma.classSession.findFirst({ where: { id: sessionId, courseId } })
    if (!existing) throw ApiError.notFound('Class session not found for this course')

    const data = req.body
    const nextBatchId = data.batchId !== undefined ? (data.batchId ? Number(data.batchId) : null) : existing.batchId
    if (nextBatchId) {
      const batch = await prisma.courseBatch.findFirst({ where: { id: nextBatchId, courseId } })
      if (!batch) throw ApiError.badRequest('Selected batch does not belong to this course')
    }

    const updated = await prisma.classSession.update({
      where: { id: sessionId },
      data: {
        batchId: nextBatchId,
        sessionNumber: data.sessionNumber !== undefined ? Number(data.sessionNumber) : undefined,
        moduleTitle: data.moduleTitle,
        title: data.title,
        description: data.description !== undefined ? data.description || null : undefined,
        scheduledAt: data.scheduledAt !== undefined ? (data.scheduledAt ? new Date(data.scheduledAt) : null) : undefined,
        durationMinutes: data.durationMinutes !== undefined ? Number(data.durationMinutes) : undefined,
        status: data.status,
        isFreePreview: data.isFreePreview !== undefined ? Boolean(data.isFreePreview) : undefined,
        recordingUrl: data.recordingUrl !== undefined ? data.recordingUrl || null : undefined,
        recordedAt:
          data.status === 'RECORDED' && !existing.recordedAt
            ? data.recordedAt
              ? new Date(data.recordedAt)
              : new Date()
            : data.recordedAt !== undefined
              ? data.recordedAt
                ? new Date(data.recordedAt)
                : null
              : undefined,
        streamRoomRef: data.streamRoomRef !== undefined ? data.streamRoomRef || null : undefined,
        notesUrl: data.notesUrl !== undefined ? data.notesUrl || null : undefined,
      },
    })

    return successResponse(res, updated, 'Class session updated successfully')
  } catch (error) {
    next(error)
  }
}

export async function deleteSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    const sessionId = parseInt(String(req.params.sessionId), 10)
    if (isNaN(courseId) || isNaN(sessionId)) throw ApiError.badRequest('Invalid ID')

    const existing = await prisma.classSession.findFirst({ where: { id: sessionId, courseId } })
    if (!existing) throw ApiError.notFound('Class session not found for this course')

    await prisma.classSession.delete({ where: { id: sessionId } })
    return successResponse(res, { id: sessionId }, 'Class session deleted successfully')
  } catch (error) {
    next(error)
  }
}

export async function markSessionRecorded(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const courseId = parseInt(String(req.params.courseId), 10)
    const sessionId = parseInt(String(req.params.sessionId), 10)
    if (isNaN(courseId) || isNaN(sessionId)) throw ApiError.badRequest('Invalid ID')

    const existing = await prisma.classSession.findFirst({ where: { id: sessionId, courseId } })
    if (!existing) throw ApiError.notFound('Class session not found for this course')

    const { recordingUrl, notesUrl } = req.body || {}
    const fallbackUrl = `/videos/lecture-${((existing.sessionNumber - 1) % 3) + 1}.mp4`
    const resolvedRecordingUrl =
      typeof recordingUrl === 'string' && recordingUrl.trim()
        ? recordingUrl.trim()
        : existing.recordingUrl || fallbackUrl

    const updated = await prisma.classSession.update({
      where: { id: sessionId },
      data: {
        status: 'RECORDED',
        recordingUrl: resolvedRecordingUrl,
        recordedAt: existing.recordedAt || new Date(),
        notesUrl: typeof notesUrl === 'string' ? notesUrl.trim() || null : existing.notesUrl,
      },
    })

    logAuditEvent({
      action: 'SESSION_MARKED_RECORDED',
      entity: 'ClassSession',
      entityId: updated.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { courseId, title: updated.title, recordingUrl: updated.recordingUrl },
    })

    return successResponse(res, updated, 'Live session marked as recorded and published to replay archive')
  } catch (error) {
    next(error)
  }
}
