import { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../../config/db'
import { successResponse, paginatedResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { AuthRequest } from '../../middlewares/auth'
import { logAuditEvent } from '../audit/audit.service'
import { registerForEvent as canonicalRegisterForEvent } from '../events/events.controller'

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

    const enrollments = await prisma.enrollment.findMany({
      where: { email: req.user.email },
      include: { course: true },
      orderBy: { createdAt: 'desc' },
    })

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
      skills: ['Production Architecture', 'State Management', 'Full Stack Deployment'],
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

export async function enrollInCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized('Authentication required')
    const courseIdParam = req.params.courseId || req.body.courseId
    const courseId = parseInt(String(courseIdParam), 10)

    if (isNaN(courseId)) {
      throw ApiError.badRequest('Valid course ID is required')
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) {
      throw ApiError.notFound('Course not found')
    }
    if (course.isArchived) {
      throw ApiError.badRequest('Cannot enroll in an archived course')
    }

    const existing = await prisma.enrollment.findFirst({
      where: {
        email: req.user.email,
        courseId,
      },
      include: { course: true },
    })

    if (existing) {
      if (req.body?.paymentId && existing.paymentId === 'HOLD_PAYMENT_PENDING') {
        const updated = await prisma.enrollment.update({
          where: { id: existing.id },
          data: {
            paymentId: req.body.paymentId,
            amount: req.body?.amount !== undefined ? parseFloat(String(req.body.amount)) : existing.amount,
            status: 'CONFIRMED',
          },
          include: { course: true },
        })
        return successResponse(res, updated, 'Payment recorded and enrollment confirmed')
      }
      return successResponse(res, existing, 'Already enrolled in this course')
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    })

    const studentName = req.body?.studentName || req.user.name
    const phone = req.body?.phone || studentProfile?.phone || '9876543210'
    const amount = req.body?.amount !== undefined ? parseFloat(String(req.body.amount)) : course.price
    const paymentId = req.body?.paymentId || `pay_rzp_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`

    const enrollment = await prisma.enrollment.create({
      data: {
        studentName,
        email: req.user.email,
        phone,
        courseId,
        status: 'CONFIRMED',
        amount,
        paymentId,
      },
      include: { course: true },
    })

    return successResponse(res, enrollment, 'Successfully enrolled in course', 201)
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

    const { status } = req.body
    const validStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REFUNDED']
    if (!status || !validStatuses.includes(String(status).toUpperCase())) {
      throw ApiError.badRequest(`Status must be one of: ${validStatuses.join(', ')}`)
    }

    const updated = await prisma.enrollment.update({
      where: { id },
      data: { status: String(status).toUpperCase() as any },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            thumbnail: true,
            isArchived: true,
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
    const { email, courseId, studentName, phone, enquiryId } = req.body

    if (!email || !courseId) {
      throw ApiError.badRequest('Student email and course ID are required')
    }

    const targetCourseId = parseInt(String(courseId), 10)
    if (isNaN(targetCourseId)) {
      throw ApiError.badRequest('Invalid course ID')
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
              include: { course: true },
            })

            if (activeEnrollment) {
              return {
                enrollment: activeEnrollment,
                isAlreadyEnrolled: true,
                message: 'Student is already actively enrolled in this course',
                statusCode: 200,
              }
            }

            // 3. Create fresh confirmed enrollment with zero balance and null paymentId
            const enrollment = await tx.enrollment.create({
              data: {
                studentName: targetStudentName,
                email: normalizedEmail,
                phone: targetPhone,
                courseId: targetCourseId,
                status: 'CONFIRMED',
                amount: 0,
                paymentId: null, // Strictly null: preserves financial truth for manual grants
              },
              include: { course: true },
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
