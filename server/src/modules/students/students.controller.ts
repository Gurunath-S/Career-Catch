import { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../../config/db'
import { successResponse, paginatedResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { AuthRequest } from '../../middlewares/auth'
import { logAuditEvent } from '../audit/audit.service'
import { registerForEvent as canonicalRegisterForEvent } from '../events/events.controller'

const ACTIVE_ENROLLMENT_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED'] as const

async function resolveBatchForEnrollment(
  tx: Prisma.TransactionClient,
  course: { id: number; deliveryMode: string },
  requestedBatchId?: number | null,
  options: { requireOpenBatchForLive?: boolean } = {}
): Promise<number | null> {
  if (requestedBatchId !== undefined && requestedBatchId !== null) {
    const batch = await tx.courseBatch.findFirst({
      where: { id: requestedBatchId, courseId: course.id },
      include: {
        enrollments: {
          where: { status: { in: [...ACTIVE_ENROLLMENT_STATUSES] } },
          select: { id: true },
        },
      },
    })
    if (!batch) {
      throw ApiError.badRequest('Selected batch does not belong to this course')
    }
    if (!batch.isEnrollmentOpen || !['UPCOMING', 'ONGOING'].includes(batch.status)) {
      throw ApiError.badRequest('Enrollment is closed for the selected batch')
    }
    if (batch.capacity !== null && batch.capacity !== undefined && batch.enrollments.length >= batch.capacity) {
      throw ApiError.badRequest('Selected batch is already full')
    }
    return batch.id
  }

  if (course.deliveryMode !== 'LIVE') {
    return null
  }

  const openBatches = await tx.courseBatch.findMany({
    where: {
      courseId: course.id,
      isEnrollmentOpen: true,
      status: { in: ['ONGOING', 'UPCOMING'] },
    },
    orderBy: [{ startDate: 'asc' }],
    include: {
      enrollments: {
        where: { status: { in: [...ACTIVE_ENROLLMENT_STATUSES] } },
        select: { id: true },
      },
    },
  })

  const availableBatch = openBatches.find(
    (b) => b.capacity === null || b.capacity === undefined || b.enrollments.length < b.capacity
  )

  if (!availableBatch) {
    if (options.requireOpenBatchForLive) {
      throw ApiError.badRequest('No open batch is currently available for enrollment in this live course')
    }
    return null
  }

  return availableBatch.id
}

async function resolveSessionsForEnrollment(
  courseId: number,
  deliveryMode: string,
  batchId?: number | null
) {
  if (batchId) {
    return prisma.classSession.findMany({
      where: {
        courseId,
        status: { not: 'CANCELLED' },
        OR: [{ batchId }, { batchId: null }],
      },
      orderBy: [{ sessionNumber: 'asc' }, { scheduledAt: 'asc' }],
    })
  }

  if (deliveryMode === 'LIVE') {
    const fallbackBatch = await prisma.courseBatch.findFirst({
      where: { courseId, status: { in: ['ONGOING', 'UPCOMING'] } },
      orderBy: { startDate: 'asc' },
    })
    if (fallbackBatch) {
      return prisma.classSession.findMany({
        where: {
          courseId,
          status: { not: 'CANCELLED' },
          OR: [{ batchId: fallbackBatch.id }, { batchId: null }],
        },
        orderBy: [{ sessionNumber: 'asc' }, { scheduledAt: 'asc' }],
      })
    }
  }

  return prisma.classSession.findMany({
    where: { courseId, status: { not: 'CANCELLED' } },
    orderBy: [{ sessionNumber: 'asc' }, { scheduledAt: 'asc' }],
  })
}

// ─── STUDENT SELF-SERVICE ─────────────────────────────────────────────

export async function getStudentProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')

    let profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, role: true } },
        eventRegistrations: {
          include: {
            event: {
              select: {
                id: true,
                title: true,
                slug: true,
                eventDate: true,
                duration: true,
                location: true,
                bannerUrl: true,
                speakerName: true,
                speakerRole: true,
                speakerCompany: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!profile) {
      // Auto-provision profile shell
      profile = await prisma.studentProfile.create({
        data: {
          userId: req.user.id,
          phone: '',
          skills: [],
        },
        include: {
          user: { select: { id: true, name: true, email: true, avatar: true, role: true } },
          eventRegistrations: { include: { event: true } },
        },
      })
    }

    return successResponse(res, profile)
  } catch (error) {
    next(error)
  }
}

export async function updateStudentProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')
    const {
      name,
      avatar,
      phone,
      education,
      college,
      graduationYear,
      currentRole,
      learningGoal,
      desiredRoles,
      interestedCourse,
      skills,
      bio,
      resumeUrl,
      onboardingCompleted,
    } = req.body

    // Update User name/avatar if provided
    if (avatar !== undefined || (name && typeof name === 'string')) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: {
          avatar: avatar !== undefined ? avatar : undefined,
          name: name ? name.trim() : undefined,
        },
      })
    }

    const toNullable = (v: any) =>
      v === undefined ? undefined : v === null || (typeof v === 'string' && !v.trim()) ? null : v

    const updated = await prisma.studentProfile.upsert({
      where: { userId: req.user.id },
      update: {
        phone: toNullable(phone),
        education: toNullable(education),
        college: toNullable(college),
        graduationYear: graduationYear !== undefined ? (graduationYear ? Number(graduationYear) : null) : undefined,
        currentRole: toNullable(currentRole),
        learningGoal: toNullable(learningGoal),
        desiredRoles: Array.isArray(desiredRoles)
          ? desiredRoles.map((r: any) => String(r).trim()).filter(Boolean)
          : undefined,
        interestedCourse: toNullable(interestedCourse),
        skills: Array.isArray(skills)
          ? skills.map((s: any) => String(s).trim()).filter(Boolean)
          : undefined,
        bio: toNullable(bio),
        resumeUrl: toNullable(resumeUrl),
        onboardingCompleted: typeof onboardingCompleted === 'boolean' ? onboardingCompleted : undefined,
      },
      create: {
        userId: req.user.id,
        phone: phone || '',
        education: toNullable(education) ?? null,
        college: toNullable(college) ?? null,
        graduationYear: graduationYear ? Number(graduationYear) : null,
        currentRole: toNullable(currentRole) ?? null,
        learningGoal: toNullable(learningGoal) ?? null,
        desiredRoles: Array.isArray(desiredRoles)
          ? desiredRoles.map((r: any) => String(r).trim()).filter(Boolean)
          : [],
        interestedCourse: toNullable(interestedCourse) ?? null,
        skills: Array.isArray(skills)
          ? skills.map((s: any) => String(s).trim()).filter(Boolean)
          : [],
        bio: toNullable(bio) ?? null,
        resumeUrl: toNullable(resumeUrl) ?? null,
        onboardingCompleted: typeof onboardingCompleted === 'boolean' ? onboardingCompleted : false,
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
      },
    })

    return successResponse(res, updated, 'Profile updated successfully')
  } catch (error) {
    next(error)
  }
}

export async function getRegisteredEvents(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')

    const registrations = await prisma.eventRegistration.findMany({
      where: { student: { userId: req.user.id } },
      include: {
        event: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return successResponse(res, registrations)
  } catch (error) {
    next(error)
  }
}

// Backward-compatible alias routing to canonical register handler
export const registerForEvent = canonicalRegisterForEvent

export async function getStudentCourses(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')

    const rawEnrollments = await prisma.enrollment.findMany({
      where: {
        email: req.user.email,
        status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
      },
      include: {
        course: true,
        batch: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const enrollments = await Promise.all(
      rawEnrollments.map(async (e) => {
        const sessions = await resolveSessionsForEnrollment(
          e.courseId,
          e.course.deliveryMode,
          e.batchId
        )
        const recordedCount = sessions.filter((s) => s.status === 'RECORDED').length
        const upcomingSessions = sessions.filter(
          (s) => s.status === 'UPCOMING' || s.status === 'LIVE_NOW'
        )
        const nextSession = upcomingSessions[0] || null
        return {
          ...e,
          recordedCount,
          upcomingCount: upcomingSessions.length,
          nextSession,
        }
      })
    )

    const demoBookings = await prisma.demoRequest.findMany({
      where: { email: req.user.email },
      orderBy: { createdAt: 'desc' },
    })

    const ongoing = enrollments.filter((e) => e.status !== 'COMPLETED')
    const completed = enrollments.filter((e) => e.status === 'COMPLETED')
    const certificates = completed.map((e) => ({
      id: `CC-CERT-${e.id}-${new Date(e.updatedAt).getFullYear()}`,
      courseTitle: e.course.title,
      courseSlug: e.course.slug,
      studentName: e.studentName || req.user?.name || 'Student',
      completedDate: e.updatedAt,
      grade: 'A+ Distinguished',
      duration: e.course.duration,
      skills: e.course.skills?.length
        ? e.course.skills.slice(0, 4)
        : ['Production Architecture', 'State Management', 'Full Stack Deployment'],
    }))

    return successResponse(res, {
      all: enrollments,
      ongoing,
      completed,
      certificates,
      demoBookings,
    })
  } catch (error) {
    next(error)
  }
}

export async function getStudentCourseWorkspace(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')

    const idOrSlug = String(req.params.idOrSlug)
    const isNumeric = /^\d+$/.test(idOrSlug)

    const course = await prisma.course.findFirst({
      where: isNumeric ? { id: parseInt(idOrSlug, 10) } : { slug: idOrSlug },
      include: {
        batches: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { startDate: 'asc' },
        },
      },
    })

    if (!course) {
      throw ApiError.notFound('Course not found')
    }

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        email: req.user.email,
        courseId: course.id,
        status: { in: ['CONFIRMED', 'COMPLETED'] },
      },
      include: { batch: true },
      orderBy: { createdAt: 'desc' },
    })

    if (!enrollment) {
      throw ApiError.forbidden(
        'Active paid enrollment is required to access recorded replays and live class schedules.'
      )
    }

    const sessions = await resolveSessionsForEnrollment(
      course.id,
      course.deliveryMode,
      enrollment.batchId
    )

    return successResponse(res, {
      course,
      enrollment,
      batch: enrollment.batch || null,
      sessions,
    })
  } catch (error) {
    next(error)
  }
}

export async function getStudentUpcomingClasses(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')

    const activeEnrollments = await prisma.enrollment.findMany({
      where: {
        email: req.user.email,
        status: 'CONFIRMED',
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            instructor: true,
            deliveryMode: true,
            thumbnail: true,
          },
        },
        batch: {
          select: {
            id: true,
            name: true,
            scheduleSummary: true,
          },
        },
      },
    })

    const upcomingItems: Array<Record<string, unknown>> = []

    for (const enr of activeEnrollments) {
      const sessions = await resolveSessionsForEnrollment(
        enr.courseId,
        enr.course.deliveryMode,
        enr.batchId
      )
      for (const s of sessions) {
        if (s.status === 'UPCOMING' || s.status === 'LIVE_NOW') {
          upcomingItems.push({
            ...s,
            course: enr.course,
            batch: enr.batch || null,
          })
        }
      }
    }

    upcomingItems.sort((a, b) => {
      const ta = a.scheduledAt ? new Date(a.scheduledAt as string).getTime() : Number.MAX_SAFE_INTEGER
      const tb = b.scheduledAt ? new Date(b.scheduledAt as string).getTime() : Number.MAX_SAFE_INTEGER
      return ta - tb
    })

    return successResponse(res, upcomingItems.slice(0, 20))
  } catch (error) {
    next(error)
  }
}

export async function enrollInCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')
    const courseIdParam = req.params.courseId || req.body.courseId
    const courseId = parseInt(String(courseIdParam), 10)
    const rawBatchId = req.body?.batchId
    const requestedBatchId =
      rawBatchId !== undefined && rawBatchId !== null && rawBatchId !== ''
        ? parseInt(String(rawBatchId), 10)
        : undefined

    if (isNaN(courseId)) {
      throw ApiError.badRequest('Valid course ID is required')
    }
    if (requestedBatchId !== undefined && isNaN(requestedBatchId)) {
      throw ApiError.badRequest('Valid batch ID is required')
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    })

    const { enrollment, alreadyEnrolled, message } = await prisma.$transaction(async (tx) => {
      const course = await tx.course.findUnique({ where: { id: courseId } })
      if (!course) {
        throw ApiError.notFound('Course not found')
      }
      if (course.isArchived) {
        throw ApiError.badRequest('Cannot enroll in an archived course')
      }

      const existing = await tx.enrollment.findFirst({
        where: {
          email: req.user!.email,
          courseId,
          status: { in: [...ACTIVE_ENROLLMENT_STATUSES] },
        },
        include: { course: true, batch: true },
      })

      if (existing) {
        if (req.body?.paymentId && existing.paymentId === 'HOLD_PAYMENT_PENDING') {
          const batchId =
            existing.batchId ||
            (await resolveBatchForEnrollment(tx, course, requestedBatchId, {
              requireOpenBatchForLive: true,
            }))
          const updated = await tx.enrollment.update({
            where: { id: existing.id },
            data: {
              paymentId: req.body.paymentId,
              amount: req.body?.amount !== undefined ? parseFloat(String(req.body.amount)) : existing.amount,
              batchId,
              status: 'CONFIRMED',
            },
            include: { course: true, batch: true },
          })
          return {
            enrollment: updated,
            alreadyEnrolled: true,
            message: 'Payment recorded and enrollment confirmed',
          }
        }
        return {
          enrollment: existing,
          alreadyEnrolled: true,
          message: 'Already enrolled in this course',
        }
      }

      const resolvedBatchId = await resolveBatchForEnrollment(tx, course, requestedBatchId, {
        requireOpenBatchForLive: true,
      })

      const studentName = req.body?.studentName || req.user!.name
      const phone = req.body?.phone || studentProfile?.phone || '9876543210'
      const amount = req.body?.amount !== undefined ? parseFloat(String(req.body.amount)) : course.price
      const paymentId =
        req.body?.paymentId ||
        `pay_rzp_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`

      const created = await tx.enrollment.create({
        data: {
          studentName,
          email: req.user!.email,
          phone,
          courseId,
          batchId: resolvedBatchId,
          status: 'CONFIRMED',
          amount,
          paymentId,
        },
        include: { course: true, batch: true },
      })

      return {
        enrollment: created,
        alreadyEnrolled: false,
        message: 'Successfully enrolled in course',
      }
    })

    return successResponse(res, enrollment, message, alreadyEnrolled ? 200 : 201)
  } catch (error) {
    next(error)
  }
}

export async function completeCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')
    const enrollmentId = parseInt(String(req.params.enrollmentId), 10)

    const enrollment = await prisma.enrollment.findFirst({
      where: { id: enrollmentId, email: req.user.email },
      include: { course: true },
    })

    if (!enrollment) {
      throw ApiError.notFound('Enrollment not found')
    }

    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { status: 'COMPLETED' },
      include: { course: true },
    })

    return successResponse(res, updated, 'Course marked as completed')
  } catch (error) {
    next(error)
  }
}

// ─── ADMIN STUDENT MANAGEMENT ─────────────────────────────────────────

export async function listStudents(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = '1', limit = '20', search = '' } = req.query
    const pageNum = Math.max(1, parseInt(page as string, 10))
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)))

    const where: any = { role: 'STUDENT' }
    if (search && typeof search === 'string' && search.trim()) {
      const s = search.trim()
      where.OR = [
        { name: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
        { studentProfile: { college: { contains: s, mode: 'insensitive' } } },
        { studentProfile: { phone: { contains: s, mode: 'insensitive' } } },
      ]
    }

    const [total, students] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          createdAt: true,
          studentProfile: {
            select: {
              phone: true,
              college: true,
              education: true,
              graduationYear: true,
              skills: true,
              _count: { select: { eventRegistrations: true } },
            },
          },
        },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
    ])

    // Aggregate enrollment metrics for this batch of students
    const emails = students.map((s) => s.email)
    const enrollments = await prisma.enrollment.findMany({
      where: { email: { in: emails } },
      select: { email: true, status: true, courseId: true },
    })

    const enrollmentMap = new Map<string, { total: number; active: number; completed: number }>()
    for (const e of enrollments) {
      const current = enrollmentMap.get(e.email) || { total: 0, active: 0, completed: 0 }
      current.total++
      if (e.status === 'CONFIRMED' || e.status === 'PENDING') current.active++
      if (e.status === 'COMPLETED') current.completed++
      enrollmentMap.set(e.email, current)
    }

    const enriched = students.map((s) => ({
      ...s,
      enrollments: enrollmentMap.get(s.email) || { total: 0, active: 0, completed: 0 },
    }))

    return paginatedResponse(res, enriched, pageNum, limitNum, total)
  } catch (error) {
    next(error)
  }
}

export async function getStudentById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id)

    const student = await prisma.user.findFirst({
      where: { id, role: 'STUDENT' },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        createdAt: true,
        studentProfile: {
          include: {
            eventRegistrations: {
              include: { event: true },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    })

    if (!student) throw ApiError.notFound('Student record not found')

    // Fetch all course enrollments with course details
    const enrollments = await prisma.enrollment.findMany({
      where: { email: student.email },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            duration: true,
            thumbnail: true,
            isArchived: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return successResponse(res, {
      ...student,
      enrollments,
    })
  } catch (error) {
    next(error)
  }
}

export async function listEnrollments(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = '1', limit = '20', search = '', status } = req.query
    const pageNum = Math.max(1, parseInt(page as string, 10))
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)))

    const andConditions: any[] = []

    if (status && typeof status === 'string' && status !== 'ALL') {
      andConditions.push({ status: status.toUpperCase() })
    }

    if (search && typeof search === 'string' && search.trim()) {
      const s = search.trim()
      andConditions.push({
        OR: [
          { studentName: { contains: s, mode: 'insensitive' } },
          { email: { contains: s, mode: 'insensitive' } },
          { phone: { contains: s, mode: 'insensitive' } },
          { paymentId: { contains: s, mode: 'insensitive' } },
          { course: { title: { contains: s, mode: 'insensitive' } } },
        ],
      })
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {}

    const [total, enrollments] = await Promise.all([
      prisma.enrollment.count({ where }),
      prisma.enrollment.findMany({
        where,
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              category: true,
              thumbnail: true,
              isArchived: true,
              deliveryMode: true,
            },
          },
          batch: {
            select: {
              id: true,
              name: true,
              startDate: true,
              endDate: true,
              status: true,
            },
          },
        },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
    ])

    return paginatedResponse(res, enrollments, pageNum, limitNum, total)
  } catch (error) {
    next(error)
  }
}

export async function updateEnrollmentStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) throw ApiError.badRequest('Invalid enrollment ID')

    const { status, batchId } = req.body
    const validStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REFUNDED']
    if (status !== undefined && !validStatuses.includes(String(status).toUpperCase())) {
      throw ApiError.badRequest(`Status must be one of: ${validStatuses.join(', ')}`)
    }

    const existing = await prisma.enrollment.findUnique({ where: { id } })
    if (!existing) throw ApiError.notFound('Enrollment not found')

    let nextBatchId: number | null | undefined = undefined
    if (batchId !== undefined) {
      if (batchId === null || batchId === '') {
        nextBatchId = null
      } else {
        const parsedBatchId = parseInt(String(batchId), 10)
        if (isNaN(parsedBatchId)) throw ApiError.badRequest('Invalid batch ID')
        const batch = await prisma.courseBatch.findFirst({
          where: { id: parsedBatchId, courseId: existing.courseId },
        })
        if (!batch) throw ApiError.badRequest('Selected batch does not belong to this course')
        nextBatchId = parsedBatchId
      }
    }

    const updated = await prisma.enrollment.update({
      where: { id },
      data: {
        status: status !== undefined ? (String(status).toUpperCase() as any) : undefined,
        batchId: nextBatchId,
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            thumbnail: true,
            isArchived: true,
            deliveryMode: true,
          },
        },
        batch: {
          select: {
            id: true,
            name: true,
            startDate: true,
            endDate: true,
            status: true,
          },
        },
      },
    })

    logAuditEvent({
      action: 'ENROLLMENT_STATUS_UPDATED',
      entity: 'Enrollment',
      entityId: updated.id,
      actorId: req.user?.id || 'admin',
      actorEmail: req.user?.email || 'admin@careercatch.in',
      details: { status: updated.status, courseTitle: updated.course?.title },
    })

    return successResponse(res, updated, 'Enrollment status updated successfully')
  } catch (error) {
    next(error)
  }
}

/**
 * Concurrency-safe, transactional administrative student enrollment.
 * Uses PostgreSQL Serializable isolation with bounded P2034 conflict retry.
 * Prevents duplicate active enrollments while permitting legitimate re-enrollment after cancellation.
 * Ensures enrollment creation and enquiry status updates occur within the same atomic transaction.
 */
export async function adminEnrollStudent(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { email, courseId, batchId, studentName, phone, enquiryId } = req.body

    if (!email || !courseId) {
      throw ApiError.badRequest('Student email and course ID are required')
    }

    const targetCourseId = parseInt(String(courseId), 10)
    if (isNaN(targetCourseId)) {
      throw ApiError.badRequest('Invalid course ID')
    }
    const requestedBatchId =
      batchId !== undefined && batchId !== null && batchId !== ''
        ? parseInt(String(batchId), 10)
        : undefined
    if (requestedBatchId !== undefined && isNaN(requestedBatchId)) {
      throw ApiError.badRequest('Invalid batch ID')
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const targetStudentName = studentName ? String(studentName).trim() : normalizedEmail.split('@')[0]
    const targetPhone = phone ? String(phone).trim() : ''

    const MAX_RETRIES = 3
    let attempt = 0
    let lastError: any = null

    while (attempt < MAX_RETRIES) {
      attempt++
      try {
        const result = await prisma.$transaction(
          async (tx) => {
            // 1. Validate course existence
            const course = await tx.course.findUnique({
              where: { id: targetCourseId },
            })
            if (!course) {
              throw ApiError.notFound('Course not found')
            }
            if (course.isArchived) {
              throw ApiError.badRequest('Cannot enroll student in an archived course')
            }

            // 2. Check for existing ACTIVE enrollment
            // Active statuses: CONFIRMED, COMPLETED, PENDING
            // CANCELLED and REFUNDED are NOT active, preserving legitimate re-enrollment!
            const activeEnrollment = await tx.enrollment.findFirst({
              where: {
                email: normalizedEmail,
                courseId: targetCourseId,
                status: { in: ['CONFIRMED', 'COMPLETED', 'PENDING'] },
              },
              include: { course: true, batch: true },
            })

            if (activeEnrollment) {
              return {
                enrollment: activeEnrollment,
                isAlreadyEnrolled: true,
                message: 'Student is already actively enrolled in this course',
                statusCode: 200,
              }
            }

            const resolvedBatchId = await resolveBatchForEnrollment(
              tx,
              course,
              requestedBatchId,
              { requireOpenBatchForLive: false }
            )

            // 3. Create fresh confirmed enrollment with zero balance and null paymentId
            const enrollment = await tx.enrollment.create({
              data: {
                studentName: targetStudentName,
                email: normalizedEmail,
                phone: targetPhone,
                courseId: targetCourseId,
                batchId: resolvedBatchId,
                status: 'CONFIRMED',
                amount: 0,
                paymentId: null, // Strictly null: preserves financial truth for manual grants
              },
              include: { course: true, batch: true },
            })

            // 4. If enquiryId is provided, update Enquiry within the SAME atomic transaction
            if (enquiryId !== undefined && enquiryId !== null && enquiryId !== '') {
              const targetEnquiryId = parseInt(String(enquiryId), 10)
              if (isNaN(targetEnquiryId)) {
                throw ApiError.badRequest('Invalid enquiry ID')
              }

              const existingEnquiry = await tx.enquiry.findUnique({
                where: { id: targetEnquiryId },
              })
              if (!existingEnquiry) {
                throw ApiError.notFound('Associated enquiry not found')
              }

              const counselorNote = `[Converted] Enrolled into Course #${targetCourseId} (${course.title}) by Admin (${req.user?.email || 'admin'}) on ${new Date().toISOString()}`
              const updatedNotes = existingEnquiry.notes
                ? `${existingEnquiry.notes}\n${counselorNote}`
                : counselorNote

              await tx.enquiry.update({
                where: { id: targetEnquiryId },
                data: {
                  status: 'ENROLLED',
                  notes: updatedNotes,
                },
              })
            }

            return {
              enrollment,
              isAlreadyEnrolled: false,
              message: 'Student successfully enrolled by administrator',
              statusCode: 201,
            }
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            timeout: 10000,
            maxWait: 5000,
          }
        )

        logAuditEvent({
          action: result.isAlreadyEnrolled ? 'ENROLLMENT_VERIFIED_EXISTING' : 'STUDENT_ENROLLED',
          entity: 'Enrollment',
          entityId: result.enrollment.id,
          actorId: req.user?.id || 'admin',
          actorEmail: req.user?.email || 'admin@careercatch.in',
          details: {
            studentEmail: normalizedEmail,
            courseId: targetCourseId,
            isExistingActive: result.isAlreadyEnrolled,
            linkedEnquiryId: enquiryId || null,
          },
        })

        return successResponse(res, result.enrollment, result.message, result.statusCode)
      } catch (err: any) {
        lastError = err
        // Handle Prisma P2034 (serialization failure / deadlock) with bounded retry
        if (err?.code === 'P2034' && attempt < MAX_RETRIES) {
          // Bounded jittered backoff before retrying
          await new Promise((resolve) => setTimeout(resolve, 50 * attempt + Math.floor(Math.random() * 25)))
          continue
        }
        throw err
      }
    }

    throw lastError || ApiError.internal('Enrollment transaction failed after retries')
  } catch (error) {
    next(error)
  }
}
