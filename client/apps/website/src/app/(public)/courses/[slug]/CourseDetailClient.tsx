'use client'

import { useEffect, useState, useMemo, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Breadcrumbs from '@/components/layout/Breadcrumbs'
import Footer from '@/components/layout/Footer'
import { apiService } from '@/services/api'
import { Course } from '@careercatch/shared-types'
import { COURSES } from '@/lib/constants'
import { DemoBookingModal } from '@/components/modals/DemoBookingModal'
import { AuthModal } from '@/components/modals/AuthModal'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { useNotifications } from '@/context/NotificationContext'
import { recordRecentlyViewedCourse } from '@/components/layout/NavbarSearch'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import { showToast } from '@/lib/toast'
import {
  Star,
  Clock,
  Users,
  CaretDown,
  CaretUp,
  Code,
  Certificate,
  Globe,
  DeviceMobile,
  Check,
  Play,
  ShareNetwork,
  Heart,
  FileText,
  DownloadSimple,
  Infinity as InfinityIcon,
  X,
  VideoCamera,
} from '@phosphor-icons/react'
import {
  isAwsS3Course,
  getLectureVideoUrl,
  getCoursePreviewVideo,
  resolveVideoUrl,
  USE_DEMO_VIDEO,
  AWS_COURSE_SYLLABUS,
} from '@/lib/video'

interface LectureItem {
  id: string
  title: string
  duration: string
  preview: boolean
  description: string
  videoUrl?: string
  sessionStatus?: 'UPCOMING' | 'LIVE_NOW' | 'RECORDED' | 'CANCELLED'
  scheduledAt?: string | Date | null
}

interface SyllabusSection {
  module: string
  weeks?: string
  duration?: string
  lecturesCount?: number
  exercise?: string
  topics?: string[]
  lectures: LectureItem[]
}

const DEFAULT_SYLLABUS: SyllabusSection[] = [
  {
    module: 'Section 1: Foundations, Architecture & Modern Tooling',
    weeks: 'Weeks 1-3',
    duration: '3h 45m',
    lecturesCount: 6,
    exercise: 'Build a modular CLI state-driven task runner from scratch.',
    lectures: [
      {
        id: 's1-l1',
        title: '1. Course Orientation, Prerequisites & Setup',
        duration: '08:24',
        preview: true,
        description:
          'Understand the end-to-end curriculum roadmap, install Node.js, Git, Docker, and configure VS Code with professional ESLint and Prettier setups.',
      },
      {
        id: 's1-l2',
        title: '2. Core Programming Syntax & Modern ECMAScript Standards',
        duration: '14:15',
        preview: true,
        description:
          'Deep dive into ESNext syntax, closures, prototypes, asynchronous JavaScript (Promises, async/await), and TypeScript type annotations.',
      },
      {
        id: 's1-l3',
        title: '3. Data Structures, Memory Management & Algorithmic Thinking',
        duration: '22:40',
        preview: false,
        description:
          'Analyze space and time complexity (Big-O), memory allocation, stack vs heap, arrays, linked lists, hashmaps, and algorithmic problem-solving techniques.',
      },
      {
        id: 's1-l4',
        title: '4. Clean Code Principles, Modular File Structure & Monorepos',
        duration: '18:50',
        preview: false,
        description:
          'Learn separation of concerns, SOLID principles, code smell detection, domain-driven directory structures, and scalable repository patterns.',
      },
      {
        id: 's1-l5',
        title: '5. Git Workflows, Branching Strategies & Conventional Commits',
        duration: '12:35',
        preview: true,
        description:
          'Master trunk-based development, feature branch rebasing, writing semantic conventional commit messages, and creating professional GitHub pull requests.',
      },
      {
        id: 's1-l6',
        title: '6. Hands-On Lab: Building an Interactive CLI State Engine',
        duration: '28:10',
        preview: false,
        description:
          'Apply Section 1 fundamentals by architecting an interactive command-line interface with persistent JSON state, file I/O streams, and automated unit test assertions.',
      },
    ],
  },
  {
    module: 'Section 2: Real-World Implementation & Full Stack APIs',
    weeks: 'Weeks 4-7',
    duration: '4h 30m',
    lecturesCount: 6,
    exercise: 'Design and deploy a full CRUD REST API with live PostgreSQL database.',
    lectures: [
      {
        id: 's2-l1',
        title: '7. Architecture Deep Dive: Client vs Server Rendering',
        duration: '16:10',
        preview: true,
        description:
          'Examine monolithic, modular, and microservice rendering paradigms, comparing Client-Side Rendering (CSR), Server-Side Rendering (SSR), and Edge Streaming.',
      },
      {
        id: 's2-l2',
        title: '8. Next.js App Router, Server Components & Dynamic Routing',
        duration: '25:45',
        preview: false,
        description:
          'Build high-performance client applications with React 19, Server Components, suspense boundaries, layout nesting, and optimized asset loading.',
      },
      {
        id: 's2-l3',
        title: '9. RESTful API Design, Route Handlers & Zod Validation',
        duration: '21:30',
        preview: false,
        description:
          'Design clean REST contracts, implement typed route handlers, construct schema validation layers with Zod, and structure consistent HTTP error responses.',
      },
      {
        id: 's2-l4',
        title: '10. Relational Database Modeling with PostgreSQL & Prisma ORM',
        duration: '32:15',
        preview: false,
        description:
          'Design relational database schemas, execute migrations, configure one-to-many and many-to-many relationships, write raw SQL queries, and optimize index performance.',
      },
      {
        id: 's2-l5',
        title: '11. Error Handling Middleware & Global Boundary Strategies',
        duration: '15:20',
        preview: false,
        description:
          'Implement central error-handling middleware, structured application logging, HTTP status code best practices, and graceful exception recoveries.',
      },
      {
        id: 's2-l6',
        title: '12. Practical Deliverable: Live PostgreSQL CRUD Microservice',
        duration: '35:00',
        preview: false,
        description:
          'Build and deploy an end-to-end full stack CRUD application with relational data persistence, schema validations, and automated integration tests.',
      },
    ],
  },
  {
    module: 'Section 3: Production Engineering, Security & Cloud Deployment',
    weeks: 'Weeks 8-10',
    duration: '3h 15m',
    lecturesCount: 5,
    exercise: 'Containerize an end-to-end full stack application and deploy to AWS / Vercel.',
    lectures: [
      {
        id: 's3-l1',
        title: '13. Authentication, Authorization & HTTP-Only Session Security',
        duration: '19:40',
        preview: true,
        description:
          'Implement robust authentication flows using HTTP-only cookies, JWT verification, password hashing with bcrypt, role-based access control (RBAC), and CSRF protection.',
      },
      {
        id: 's3-l2',
        title: '14. Performance Optimization, Edge Caching & Core Web Vitals',
        duration: '23:15',
        preview: false,
        description:
          'Profile application performance, configure Redis caching, optimize bundle size, implement debouncing, and measure Google Core Web Vitals (LCP, FID, CLS).',
      },
      {
        id: 's3-l3',
        title: '15. Containerization with Docker & Multi-Stage Builds',
        duration: '27:50',
        preview: false,
        description:
          'Write production Dockerfiles, leverage multi-stage builds for minimal image size, orchestrate local multi-container environments with Docker Compose.',
      },
      {
        id: 's3-l4',
        title: '16. Automated CI/CD Pipelines with GitHub Actions',
        duration: '18:25',
        preview: false,
        description:
          'Create automated GitHub Actions workflows to run linter checks, test suites, build Docker images, and deploy previews automatically on pull requests.',
      },
      {
        id: 's3-l5',
        title: '17. Production Deployment, Monitoring & Health Checks',
        duration: '24:10',
        preview: false,
        description:
          'Deploy containerized applications to cloud platforms (AWS / Vercel), configure SSL certificates, set up custom domain DNS, and implement uptime health check endpoints.',
      },
    ],
  },
  {
    module: 'Section 4: Capstone Project & Career Placement Prep',
    weeks: 'Weeks 11-12',
    duration: '2h 50m',
    lecturesCount: 4,
    exercise: 'Ship capstone portfolio product with live public URL and verifiable GitHub repo.',
    lectures: [
      {
        id: 's4-l1',
        title: '18. Capstone Project Architecture Design Document (PRD)',
        duration: '20:15',
        preview: true,
        description:
          'Draft a comprehensive software architecture design document specifying entity relationships, API endpoint contracts, latency targets, and non-functional requirements.',
      },
      {
        id: 's4-l2',
        title: '19. Code Review Walkthrough with Senior Engineering Mentors',
        duration: '34:40',
        preview: false,
        description:
          'Participate in live 1:1 code review sessions where Staff Engineers critique pull requests on readability, edge-case coverage, and production reliability.',
      },
      {
        id: 's4-l3',
        title: '20. Technical Interview Simulations & System Design Live Coding',
        duration: '40:10',
        preview: false,
        description:
          'Practice live coding challenges under realistic interview time limits, solve architectural scaling problems on virtual whiteboards, and receive rubric-based scoring.',
      },
      {
        id: 's4-l4',
        title: '21. Direct Recruiter Referrals, Resume Polish & Offer Negotiation',
        duration: '18:30',
        preview: false,
        description:
          'Optimize your technical resume for applicant tracking systems (ATS), polish your GitHub profile, receive direct recruiter introductions, and evaluate job offers.',
      },
    ],
  },
]

const COURSE_FAQS = [
  {
    q: 'Who is eligible to join this course?',
    a: 'Learners (B.Tech, BCA, MCA, B.Sc), fresh graduates, and working professionals looking to transition into high-growth software engineering or data roles are eligible. No prior advanced programming experience is required as we build progressively from fundamentals.',
  },
  {
    q: 'How does course enrollment work?',
    a: 'Once you enroll, you get immediate access to your learning dashboard, onboarding orientation, curriculum materials, and community channels.',
  },
  {
    q: 'What is the schedule and weekly time commitment?',
    a: 'Sessions and coursework are structured flexibly with complete access on your learning dashboard. We recommend dedicating 6 to 8 hours per week for learning modules, coding assignments, and capstone project development.',
  },
  {
    q: 'Will I receive a verifiable certificate upon completion?',
    a: 'Yes. Upon completing the modules and presenting your capstone project, you receive a cryptographically verifiable CareerCatch Completion Certificate with a unique credential ID, shareable directly on LinkedIn and resumes.',
  },
  {
    q: 'What kind of placement support is provided?',
    a: 'Our career services include personalized resume optimization, GitHub portfolio reviews, mock technical interview sessions with senior engineers, and direct referrals to over 200+ partner tech companies.',
  },
]

const REVIEWS_BREAKDOWN = [
  { stars: 5, percent: 84 },
  { stars: 4, percent: 12 },
  { stars: 3, percent: 3 },
  { stars: 2, percent: 1 },
  { stars: 1, percent: 0 },
]

interface CourseReviewItem {
  id?: string
  initials: string
  name: string
  date: string
  rating: number
  text: string
  isUserReview?: boolean
}

const VERIFIED_REVIEWS: CourseReviewItem[] = [
  {
    initials: 'KV',
    name: 'Karthik V.',
    date: 'Reviewed Oct 24, 2026',
    rating: 5,
    text: 'The syllabus is extraordinarily up to date. We built real production-grade code with TypeScript, Next.js, and PostgreSQL. Mentors reviewed my pull requests with actionable feedback.',
  },
  {
    initials: 'NS',
    name: 'Neha S.',
    date: 'Reviewed Oct 12, 2026',
    rating: 5,
    text: 'Clear explanations, practical hands-on exercises after every single module, and the capstone project is now the centerpiece of my GitHub portfolio.',
  },
  {
    initials: 'AM',
    name: 'Aditya M.',
    date: 'Reviewed Sep 28, 2026',
    rating: 5,
    text: 'Excellent pacing for working professionals and learners alike. The flexible curriculum and practical assignments allowed me to upskill without disturbing my busy schedule.',
  },
]

const NAV_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'instructor', label: 'Instructor' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'faqs', label: 'FAQs' },
]

export default function CourseDetailClient({
  slug,
  initialCourse,
}: {
  slug: string
  initialCourse: Course | null
}) {
  const router = useRouter()
  const { user } = useStudentAuth()
  const { addNotification } = useNotifications()

  const [course, setCourse] = useState<Course | null>(initialCourse)
  const [loading, setLoading] = useState(!initialCourse)

  // Curriculum accordion state: set of open section indices
  const [openSections, setOpenSections] = useState<Set<number>>(new Set([0]))

  // Expanded lectures state: set of open lecture IDs for the dropdown description
  const [openLectures, setOpenLectures] = useState<Set<string>>(new Set(['s1-l1']))

  // Description expand/collapse
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)

  // FAQ accordion state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  // Sticky sub-navbar state
  const [isSticky, setIsSticky] = useState(false)
  const [showBannerEnroll, setShowBannerEnroll] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  // Modals state
  const [demoModalOpen, setDemoModalOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [previewLectureTitle, setPreviewLectureTitle] = useState('')
  const [previewVideoUrl, setPreviewVideoUrl] = useState('')
  const [enrolling] = useState(false)
  const [isEnrolled, setIsEnrolled] = useState(false)
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null)
  const [wishlist, setWishlist] = useState<Record<number, boolean>>({})

  const isLiveCourse = (course?.deliveryMode || 'LIVE') === 'LIVE'
  const courseBatches = useMemo(() => course?.batches || [], [course?.batches])

  const isBatchEnrollable = (b: {
    status: string
    isEnrollmentOpen: boolean
    capacity?: number | null
    enrolledCount?: number
  }) => {
    const full = b.capacity !== null && b.capacity !== undefined && (b.enrolledCount ?? 0) >= b.capacity
    return b.isEnrollmentOpen && (b.status === 'ONGOING' || b.status === 'UPCOMING') && !full
  }

  useEffect(() => {
    if (!isLiveCourse || courseBatches.length === 0) {
      setSelectedBatchId(null)
      return
    }
    setSelectedBatchId((prev) => {
      if (prev && courseBatches.some((b) => b.id === prev)) return prev
      const openBatch = courseBatches.find(isBatchEnrollable) || courseBatches[0]
      return openBatch?.id ?? null
    })
  }, [isLiveCourse, courseBatches])

  const selectedBatch = useMemo(
    () => courseBatches.find((b) => b.id === selectedBatchId) || null,
    [courseBatches, selectedBatchId]
  )
  const hasOpenBatches = !isLiveCourse || courseBatches.length === 0 || courseBatches.some(isBatchEnrollable)

  // Check if currently enrolled
  useEffect(() => {
    let active = true
    async function checkEnrollment() {
      if (!user || !course) return
      try {
        const studentData = await apiService.getStudentCourses()
        if (active && studentData?.all) {
          const enrolled = studentData.all.some(
            (e: { courseId?: number; course?: { id?: number; slug?: string } }) =>
              e.courseId === course.id || e.course?.id === course.id || e.course?.slug === course.slug
          )
          setIsEnrolled(enrolled)
        }
      } catch {
        // ignore
      }
    }
    checkEnrollment()
    return () => {
      active = false
    }
  }, [user, course])

  // Reviews state (supports enrolled student reviews)
  const [reviewsList, setReviewsList] = useState<CourseReviewItem[]>(VERIFIED_REVIEWS)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewHoverRating, setReviewHoverRating] = useState<number | null>(null)
  const [reviewText, setReviewText] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)

  // Load custom student reviews from local storage
  useEffect(() => {
    if (!course?.id) return
    try {
      const stored = localStorage.getItem(`careercatch_reviews_${course.id}`)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setReviewsList([...parsed, ...VERIFIED_REVIEWS])
        }
      }
    } catch {
      // ignore
    }
  }, [course?.id])

  useEffect(() => {
    async function loadCourse() {
      if (!initialCourse) setLoading(true)
      const data = await apiService.getCourseBySlug(slug)
      if (data) setCourse(data)
      setLoading(false)
    }
    loadCourse()
  }, [slug, initialCourse])

  useEffect(() => {
    if (course) {
      recordRecentlyViewedCourse(course)
    }
  }, [course])

  // Scroll listener for sticky sub-navbar, tab highlighting, and enroll button visibility
  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsSticky(window.scrollY > 340)

          // Only show banner enroll button when the price summary enroll button is hidden/scrolled past
          const isDesktop = window.innerWidth >= 1024
          const targetBtn = document.getElementById(
            isDesktop ? 'desktop-price-summary-enroll-btn' : 'mobile-price-summary-enroll-btn'
          )
          if (targetBtn) {
            const rect = targetBtn.getBoundingClientRect()
            // Banner height is ~90px. If the button's bottom edge is <= 100px or its top is above the banner, it's scrolled out/covered.
            // Also if rect.bottom < 0 or rect.top < 90, it is no longer visible below the banner
            const isHiddenUnderBanner = rect.bottom <= 100 || rect.top < 90
            setShowBannerEnroll(isHiddenUnderBanner)
          } else {
            setShowBannerEnroll(window.scrollY > 500)
          }

          const tabs = ['overview', 'curriculum', 'instructor', 'reviews', 'faqs']
          for (const tab of [...tabs].reverse()) {
            const el = document.getElementById(tab)
            if (el) {
              const rect = el.getBoundingClientRect()
              if (rect.top <= 140) {
                setActiveTab(tab)
                break
              }
            }
          }
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTab = (id: string) => {
    setActiveTab(id)
    const el = document.getElementById(id)
    if (el) {
      const yOffset = -90
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  // Enrollment handler - redirects to Razorpay payment checkout
  const handleEnrollClick = async () => {
    if (!course) return

    if (!hasOpenBatches) {
      setDemoModalOpen(true)
      return
    }

    if (!user) {
      setAuthModalOpen(true)
      return
    }

    const qs = selectedBatchId ? `?batchId=${selectedBatchId}` : ''
    router.push(`/courses/${course.slug}/checkout${qs}`)
  }

  const handleAuthSuccess = async () => {
    if (!course) return
    const qs = selectedBatchId ? `?batchId=${selectedBatchId}` : ''
    router.push(`/courses/${course.slug}/checkout${qs}`)
  }

  // Toggle single section
  const toggleSection = (idx: number) => {
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) {
        next.delete(idx)
      } else {
        next.add(idx)
      }
      return next
    })
  }

  // Toggle single lecture description dropdown
  const toggleLecture = (lectureId: string) => {
    setOpenLectures((prev) => {
      const next = new Set(prev)
      if (next.has(lectureId)) {
        next.delete(lectureId)
      } else {
        next.add(lectureId)
      }
      return next
    })
  }

  // Toggle all sections
  const toggleAllSections = () => {
    const allCount = syllabus.length
    if (openSections.size === allCount) {
      setOpenSections(new Set())
    } else {
      setOpenSections(new Set(Array.from({ length: allCount }, (_, i) => i)))
    }
  }

  // Trigger video preview modal
  const handleOpenPreview = (lectureTitle?: string, videoUrl?: string) => {
    setPreviewLectureTitle(lectureTitle || 'Course Overview & Curriculum Preview')
    setPreviewVideoUrl(videoUrl ? resolveVideoUrl(videoUrl) : getCoursePreviewVideo(course))
    setPreviewModalOpen(true)
  }

  // Share course URL
  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      showToast.success('Course link copied to clipboard!')
    }
  }

  const toggleWishlist = (id: number) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // Submit review handler for enrolled students
  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!course) return
    if (!user) {
      setAuthModalOpen(true)
      return
    }
    if (!isEnrolled) {
      showToast.error('Only enrolled students can review this course.')
      return
    }
    if (reviewText.trim().length < 5) {
      showToast.error('Please write a short review sharing your learning experience.')
      return
    }

    setReviewSubmitting(true)
    try {
      const initials = (user.name || 'Student')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

      const newReview = {
        initials: initials || 'ST',
        name: user.name || 'Enrolled Student',
        date: `Reviewed ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        rating: reviewRating,
        text: reviewText.trim(),
        isUserReview: true,
      }

      const updated = [newReview, ...reviewsList]
      setReviewsList(updated)

      try {
        const existingStored = localStorage.getItem(`careercatch_reviews_${course.id}`)
        const storedArr = existingStored ? JSON.parse(existingStored) : []
        localStorage.setItem(`careercatch_reviews_${course.id}`, JSON.stringify([newReview, ...storedArr]))
      } catch {
        // ignore
      }

      setReviewText('')
      setShowReviewForm(false)
      showToast.success('🎉 Thank you! Your review has been submitted.')
      addNotification({
        title: `Review Published — ${course.title}`,
        message: `Your ${reviewRating}-star review has been published for ${course.title}.`,
        type: 'course',
        link: `/courses/${course.slug}#reviews`,
        showToastNotification: false,
      })
    } finally {
      setReviewSubmitting(false)
    }
  }

  // Normalized curriculum: prioritize relational ClassSession records when present, fallback to syllabus JSON
  const syllabus: SyllabusSection[] = useMemo(() => {
    const rawSessions = course?.sessions || []
    if (rawSessions.length > 0) {
      const relevantSessions =
        isLiveCourse && selectedBatchId
          ? rawSessions.filter((s) => s.batchId === selectedBatchId || s.batchId === null)
          : rawSessions

      const grouped = new Map<string, typeof relevantSessions>()
      for (const s of relevantSessions) {
        const mod = s.moduleTitle || 'Module 1: Core Curriculum'
        const list = grouped.get(mod) || []
        list.push(s)
        grouped.set(mod, list)
      }

      if (grouped.size > 0) {
        return Array.from(grouped.entries()).map(([moduleName, items]) => {
          const totalMins = items.reduce((sum, item) => sum + (item.durationMinutes || 90), 0)
          const hrs = Math.floor(totalMins / 60)
          const mins = totalMins % 60
          return {
            module: moduleName,
            duration: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
            lecturesCount: items.length,
            lectures: items.map((s) => ({
              id: `session-${s.id}`,
              title: s.title,
              duration: `${s.durationMinutes || 90}m`,
              preview: Boolean(s.isFreePreview && s.recordingUrl),
              description:
                s.description ||
                (s.status === 'RECORDED'
                  ? 'Auto-recorded replay from the live cohort session.'
                  : 'Scheduled interactive live class. Recording will appear automatically once finished.'),
              videoUrl: s.recordingUrl || undefined,
              sessionStatus: s.status,
              scheduledAt: s.scheduledAt,
            })),
          }
        })
      }
    }

    const isAws = isAwsS3Course(course)
    if (course?.syllabus && Array.isArray(course.syllabus) && course.syllabus.length > 0) {
      return (course.syllabus as unknown as Array<{
        module?: string
        title?: string
        weeks?: string
        duration?: string
        exercise?: string
        lectures?: Array<{
          id?: string
          title?: string
          duration?: string
          preview?: boolean
          isPreview?: boolean
          description?: string
          videoUrl?: string
        }>
        lessons?: Array<{
          id?: string
          title?: string
          duration?: string
          preview?: boolean
          isPreview?: boolean
          description?: string
          videoUrl?: string
        }>
        topics?: string[]
      }>).map((item, i: number) => {
        const rawItems = item.lectures || item.lessons
        return {
          module: item.module || item.title || `Section ${i + 1}: Core Fundamentals`,
          weeks: item.weeks || `Module ${i + 1}`,
          duration: item.duration || '3h 30m',
          lecturesCount: rawItems?.length || item.topics?.length || 5,
          exercise: item.exercise,
          lectures: rawItems
            ? rawItems.map((l, lidx: number) => ({
                id: l.id || `s${i + 1}-l${lidx + 1}`,
                title: l.title || `${lidx + 1}. Lecture Overview`,
                duration: l.duration || '12:00',
                preview: l.preview ?? l.isPreview ?? (lidx === 0 || lidx === 1),
                description:
                  l.description ||
                  'Examine core architectural patterns, design principles, modular abstractions, and hands-on implementations for this module deliverable.',
                videoUrl: getLectureVideoUrl(course, l.videoUrl, lidx),
              }))
            : (item.topics || []).map((t: string, tidx: number) => ({
                id: `s${i + 1}-l${tidx + 1}`,
                title: `${tidx + 1}. ${t}`,
                duration: `${10 + tidx * 3}:00`,
                preview: tidx === 0 || tidx === 1,
                description: `Deep dive into ${t}. Learn practical techniques, modular patterns, and industry-standard best practices.`,
                videoUrl: getLectureVideoUrl(course, null, tidx),
              })),
        }
      })
    }
    return isAws ? (AWS_COURSE_SYLLABUS as SyllabusSection[]) : DEFAULT_SYLLABUS
  }, [course, isLiveCourse, selectedBatchId])

  // Total lecture count & total course duration
  const totalLectures = useMemo(() => {
    return syllabus.reduce((acc, s) => acc + (s.lectures?.length || s.lecturesCount || 5), 0)
  }, [syllabus])

  const relatedCourses = useMemo(() => {
    if (!course) return []
    return COURSES.filter((c) => c.id !== course.id).slice(0, 5)
  }, [course])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-32 gap-3">
          <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-500">Loading course curriculum...</p>
        </div>
        <Footer />
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-32 px-4 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Course Not Found</h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md">
            The course details you requested could not be located. Browse our catalog of industry-aligned tracks.
          </p>
          <Link
            href="/courses"
            className="px-5 py-2.5 rounded-xl bg-[#0056D2] text-white font-semibold text-sm hover:bg-[#00419e] transition-colors shadow-sm"
          >
            Explore All Programs
          </Link>
        </div>
        <Footer />
      </div>
    )
  }

  const originalPrice = course.originalPrice || Math.round(course.price * 2.2)
  const discountPercent = Math.max(10, Math.round(((originalPrice - course.price) / originalPrice) * 100))

  return (
    <div className="bg-[#FFFFFF] min-h-screen flex flex-col justify-between font-['Inter'] text-slate-900">
      <Navbar className={isSticky ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'} />

      {/* ─── Breadcrumb Navigation ──────────────────────────────────── */}
      <Breadcrumbs
        items={[
          { label: 'Browse', href: '/courses' },
          { label: course.category, href: `/courses?category=${encodeURIComponent(course.category)}` },
          { label: course.title },
        ]}
      />

      {/* ─── Sticky Sub-Navbar on Scroll (Replaces Main Navbar at top: 0) ─── */}
      {isSticky && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-md transition-all duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-2.5 gap-4">
              <div className="flex flex-col min-w-0 pr-4">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate font-['Plus_Jakarta_Sans']">
                  {course.title}
                </h2>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-bold text-amber-500">{course.rating || 4.8} ★</span>
                  <span className="text-slate-400">({(course.reviews || 312).toLocaleString()} ratings)</span>
                  <span className="hidden sm:inline text-slate-400">• {(course.reviews * 12 + 1420).toLocaleString()} learners</span>
                </div>
              </div>

              {showBannerEnroll && (
                <div className="shrink-0 flex items-center gap-3 transition-opacity duration-200">
                  <div className="text-right hidden sm:block">
                    <div className="text-base font-bold text-slate-900">
                      ₹{course.price.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] text-slate-400 line-through">
                      ₹{originalPrice.toLocaleString('en-IN')}
                    </div>
                  </div>

                  {IS_INFO_ONLY_MODE ? (
                    <button
                      type="button"
                      onClick={() => setDemoModalOpen(true)}
                      className="px-5 py-2.5 rounded-md bg-[#0056D2] hover:bg-[#00419e] text-white text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap"
                    >
                      Enquire Now
                    </button>
                  ) : isEnrolled ? (
                    <Link
                      href={`/courses/${course.slug}/learn`}
                      className="px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                    >
                      <Play size={14} weight="fill" />
                      <span>Resume Learning</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnrollClick}
                      disabled={enrolling}
                      className="px-5 py-2.5 rounded-md bg-[#0056D2] hover:bg-[#00419e] text-white text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap"
                    >
                      {enrolling ? 'Enrolling...' : 'Enroll Now'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 sm:gap-4 border-t border-slate-100 py-1.5 overflow-x-auto scrollbar-none text-xs">
              {NAV_TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => scrollToTab(tab.id)}
                    className={`px-2.5 py-1 font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${isActive
                      ? 'border-[#0056D2] text-[#0056D2] font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                      }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <main className="relative">
        {/* ════════════════════════════════════════════════════════════════
            1. HERO BANNER: ORIGINAL LIGHT GRADIENT & COMPANY LOGO WATERMARK
           ════════════════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#EFF6FF] via-[#F8FAFC] to-[#EFF6FF] border-b border-slate-200/80 pt-8 pb-12 lg:pb-16">
          {/* Large Translucent CareerCatch Logo Watermark in Background */}
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-12 md:-right-8 md:-top-8 pointer-events-none select-none opacity-[0.08] md:opacity-[0.10] z-0 overflow-hidden"
          >
            <svg
              width="540"
              height="540"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="transform rotate-[-12deg]"
            >
              {/* Main electric blue arc */}
              <path
                d="M16 4C9.37 4 4 9.37 4 16C4 22.63 9.37 28 16 28C21.4 28 25.95 24.45 27.5 19.5"
                stroke="#155EEF"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Vibrant warm orange accent arc */}
              <path
                d="M27.8 13.5C27.2 9.8 24.6 6.8 21.2 5.2"
                stroke="#FF9F1C"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Inner blue dot */}
              <circle cx="15.5" cy="16" r="3.2" fill="#155EEF" />
              {/* Inner orange spark */}
              <circle cx="19.5" cy="12" r="1.8" fill="#FF9F1C" />
            </svg>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

              {/* Left Column (Hero Information, ~68% width on desktop) */}
              <div className="lg:col-span-8 space-y-4">
                {/* Course Title */}
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-['Plus_Jakarta_Sans'] text-[#101B3C] tracking-tight leading-tight">
                  {course.title}
                </h1>

                {/* Subtitle / Description */}
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                  {course.description ||
                    'Master industry-grade software engineering, scalable architectures, and hands-on production deployments with 1:1 senior code reviews.'}
                </p>

                {/* Ratings, Students & Badges Line */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm">
                  <span
                    className={`px-2.5 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wide border ${
                      isLiveCourse
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-slate-100 text-slate-800 border-slate-200'
                    }`}
                  >
                    {isLiveCourse ? 'Live Cohort · Auto-Recorded' : 'Self-Paced Recorded'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-800 border border-amber-200">
                    {course.duration || '6–12 Months'}
                  </span>

                  {/* Rating with Stars */}
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-amber-600">{course.rating || 4.8}</span>
                    <div className="flex items-center text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} weight="fill" />
                      ))}
                    </div>
                  </div>

                  {/* Review Count Link */}
                  <button
                    type="button"
                    onClick={() => scrollToTab('reviews')}
                    className="text-[#0056D2] hover:underline cursor-pointer font-medium"
                  >
                    ({(course.reviews || 312).toLocaleString()} ratings)
                  </button>

                  <span className="text-slate-300">•</span>

                  {/* Learners Count */}
                  <span className="text-slate-700 font-medium">
                    {(course.reviews * 12 + 1420).toLocaleString()} learners enrolled
                  </span>
                </div>

                {/* Instructor Attribution Line */}
                <div className="flex items-center gap-3 pt-1">
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                    {course.instructorAvatar ? (
                      <img
                        src={course.instructorAvatar}
                        alt={course.instructor}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users size={20} className="m-auto text-slate-600 mt-2" />
                    )}
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-500">Taught by </span>
                    <button
                      type="button"
                      onClick={() => scrollToTab('instructor')}
                      className="font-bold text-[#101B3C] hover:text-[#0056D2] underline cursor-pointer"
                    >
                      {course.instructor}
                    </button>
                    <span className="text-slate-400"> • </span>
                    <span className="text-slate-600 font-medium">Senior Engineering Mentor</span>
                  </div>
                </div>

                {/* Meta details row: Last updated, Language, Subtitles */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 pt-1">
                  <div className="flex items-center gap-1.5">
                    <Clock size={15} className="text-[#0056D2]" />
                    <span>Last updated November 2026</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Globe size={15} className="text-[#0056D2]" />
                    <span>English</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <FileText size={15} className="text-[#0056D2]" />
                    <span>English, Hindi [Auto]</span>
                  </div>
                </div>

              </div>

              {/* Right Column Spacer in Hero for Desktop (Sticky card starts here) */}
              <div className="hidden lg:block lg:col-span-4" />

            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            2. MAIN CONTAINER: COURSE CONTENT (LEFT) & FLOATING VIDEO CARD (RIGHT)
           ════════════════════════════════════════════════════════════════ */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start relative">

            {/* ─── LEFT COLUMN: COURSE CONTENT FIRST (~68% width) ─── */}
            <div className="lg:col-span-8 space-y-10">

              {/* Mobile View Video Preview & Pricing Card (< lg screen) */}
              <div className="block lg:hidden bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden p-4 space-y-4">
                {/* Video Preview Box */}
                <div
                  onClick={() => handleOpenPreview()}
                  className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 cursor-pointer group shadow-sm"
                >
                  <img
                    src={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-white/95 text-slate-900 shadow-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Play size={28} weight="fill" className="ml-1 text-[#0056D2]" />
                    </div>
                    <span className="text-white font-bold text-xs mt-3 tracking-wide drop-shadow">
                      Preview this course
                    </span>
                  </div>
                </div>

                {/* Mobile Pricing & CTA */}
                <div className="space-y-3">
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-slate-900">
                      ₹{course.price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-semibold text-slate-400 line-through">
                      ₹{originalPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                      {discountPercent}% off
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                    <Clock size={14} weight="bold" />
                    <span>1 day left at this price!</span>
                  </div>

                  <div id="mobile-price-summary-enroll-btn">
                    {IS_INFO_ONLY_MODE ? (
                      <button
                        type="button"
                        onClick={() => setDemoModalOpen(true)}
                        className="w-full py-3.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                      >
                        Request Course Info &amp; Demo
                      </button>
                    ) : isEnrolled ? (
                      <Link
                        href={`/courses/${course.slug}/learn`}
                        className="w-full py-3.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer text-center flex items-center justify-center gap-2"
                      >
                        <Play size={16} weight="fill" />
                        <span>Resume Learning</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEnrollClick}
                        disabled={enrolling}
                        className="w-full py-3.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                      >
                        {enrolling
                          ? 'Enrolling...'
                          : !hasOpenBatches
                            ? 'Next Cohort Opening Soon — Notify Me'
                            : 'Enroll Now'}
                      </button>
                    )}
                  </div>

                  {!IS_INFO_ONLY_MODE && (
                    <button
                      type="button"
                      onClick={() => setDemoModalOpen(true)}
                      className="w-full py-3 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Request Course Demo
                    </button>
                  )}
                  <p className="text-[11px] text-center text-slate-500">
                    30-Day Money-Back Guarantee • Lifetime Access
                  </p>
                </div>
              </div>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 1: "WHAT YOU'LL LEARN" (Udemy Reference Box)
                 ───────────────────────────────────────────────────────────── */}
              <section
                id="overview"
                className="scroll-mt-36 p-6 sm:p-7 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-4"
              >
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  What you&apos;ll learn
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  {[
                    `Master ${course.title} from core foundations to production-grade architectural patterns.`,
                    'Build and ship real-world portfolio applications with clean, modular, and maintainable code.',
                    'Design scalable APIs, relational database schemas, migrations, and caching strategies.',
                    'Implement modern security protocols, OAuth 2.0 / JWT session authentication, and OWASP defenses.',
                    'Containerize services with Docker and establish automated CI/CD deployment pipelines on AWS / Cloud.',
                    'Receive 1:1 senior engineering pull request code reviews and direct tech placement referrals.',
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <Check size={16} weight="bold" className="text-slate-800 shrink-0 mt-0.5" />
                      <span className="text-xs sm:text-sm text-slate-700 leading-snug">{item}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 2: "SKILLS YOU WILL LEARN FROM THIS COURSE"
                 ───────────────────────────────────────────────────────────── */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                    Skills you will learn from this course
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Industry-relevant skills and practical competencies you will gain upon completing this program.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {(course.skills && course.skills.length > 0
                    ? course.skills
                    : [course.category, 'Practical Implementation', 'Problem Solving', 'Real-world Project Workflow']
                  ).map((skill, sidx) => (
                    <span
                      key={sidx}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-blue-200 bg-blue-50/80 text-xs font-semibold text-blue-800 shadow-2xs"
                    >
                      <Check size={13} weight="bold" className="text-blue-600" />
                      <span>{skill}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* ─────────────────────────────────────────────────────────────
                  COHORT BATCH PICKER (LIVE COURSES)
                 ───────────────────────────────────────────────────────────── */}
              {isLiveCourse && courseBatches.length > 0 && (
                <section className="p-6 rounded-xl border border-blue-200 bg-blue-50/40 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                        Select Your Live Cohort Batch
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Joining an ongoing batch immediately unlocks all previously auto-recorded classes plus upcoming live sessions.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {courseBatches.map((batch) => {
                      const enrollable = isBatchEnrollable(batch)
                      const isSelected = selectedBatchId === batch.id
                      const seatsLeft =
                        batch.capacity !== null && batch.capacity !== undefined
                          ? Math.max(0, batch.capacity - (batch.enrolledCount ?? 0))
                          : null

                      return (
                        <button
                          key={batch.id}
                          type="button"
                          onClick={() => setSelectedBatchId(batch.id)}
                          className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white border-[#0056D2] ring-2 ring-[#0056D2]/15 shadow-sm'
                              : 'bg-white/80 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-extrabold text-slate-900">{batch.name}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                !enrollable
                                  ? 'bg-slate-100 text-slate-500'
                                  : batch.status === 'ONGOING'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                              }`}
                            >
                              {!enrollable
                                ? seatsLeft === 0
                                  ? 'Batch Full'
                                  : 'Closed'
                                : batch.status === 'ONGOING'
                                  ? 'Ongoing · Catch Up Live'
                                  : 'Upcoming'}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-slate-600">
                            {new Date(batch.startDate).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}{' '}
                            –{' '}
                            {new Date(batch.endDate).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1">{batch.scheduleSummary}</p>
                          {seatsLeft !== null && (
                            <p className="text-[10px] font-semibold text-slate-500 mt-1">
                              {seatsLeft > 0 ? `${seatsLeft} seats left` : 'No seats remaining'}
                            </p>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 4: "COURSE CONTENT" (Accordion with Smooth Dropdowns & Lecture Descriptions)
                 ───────────────────────────────────────────────────────────── */}
              <section id="curriculum" className="scroll-mt-36 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                      Course content
                    </h2>
                    <div className="text-xs sm:text-sm text-slate-600 mt-1 flex items-center gap-1.5 flex-wrap">
                      <span>{syllabus.length} sections</span>
                      <span>•</span>
                      <span>{totalLectures} lectures</span>
                      <span>•</span>
                      <span>{course.duration || '48 Hours'} total length</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={toggleAllSections}
                    className="text-xs sm:text-sm font-bold text-[#0056D2] hover:underline cursor-pointer self-start sm:self-auto"
                  >
                    {openSections.size === syllabus.length
                      ? 'Collapse all sections'
                      : 'Expand all sections'}
                  </button>
                </div>

                {/* Accordion Sections List */}
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 bg-white shadow-2xs">
                  {syllabus.map((section, sidx) => {
                    const isOpen = openSections.has(sidx)
                    const lectureList = section.lectures || []
                    const lecturesCount = lectureList.length || section.lecturesCount || 5

                    return (
                      <div key={sidx} className="bg-white transition-all duration-200">
                        {/* Section Header Button */}
                        <button
                          type="button"
                          onClick={() => toggleSection(sidx)}
                          className="w-full flex items-center justify-between p-4 sm:p-4.5 bg-slate-50/70 hover:bg-slate-100/90 text-left transition-colors cursor-pointer select-none"
                        >
                          <div className="flex items-center gap-3 pr-4 min-w-0">
                            {isOpen ? (
                              <CaretUp size={16} weight="bold" className="text-slate-700 shrink-0" />
                            ) : (
                              <CaretDown size={16} weight="bold" className="text-slate-700 shrink-0" />
                            )}
                            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {section.module}
                            </span>
                          </div>

                          <div className="shrink-0 text-right text-xs text-slate-500 font-medium whitespace-nowrap">
                            <span>{lecturesCount} lectures</span>
                            <span className="hidden sm:inline"> • {section.duration || '3h 30m'}</span>
                          </div>
                        </button>

                        {/* Section Lectures List with Smooth Expand Animation */}
                        {isOpen && (
                          <div className="divide-y divide-slate-100 px-4 sm:px-6 py-2 bg-white transition-all duration-300">
                            {lectureList.map((lec) => {
                              const isLectureExpanded = openLectures.has(lec.id)
                              return (
                                <div key={lec.id} className="py-2.5 transition-colors">
                                  {/* Lecture Row Trigger */}
                                  <div
                                    onClick={() => toggleLecture(lec.id)}
                                    className="flex items-center justify-between gap-3 text-xs sm:text-sm cursor-pointer hover:text-[#0056D2] group select-none py-1"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-5 h-5 rounded flex items-center justify-center text-slate-500 group-hover:text-[#0056D2] shrink-0">
                                        <VideoCamera size={15} weight="duotone" />
                                      </div>
                                      <span className="text-slate-800 group-hover:text-[#0056D2] font-medium truncate">
                                        {lec.title}
                                      </span>
                                      {/* Expand/Collapse Caret indicator for lecture description */}
                                      <span className="text-slate-400 group-hover:text-[#0056D2] shrink-0">
                                        {isLectureExpanded ? (
                                          <CaretUp size={12} weight="bold" />
                                        ) : (
                                          <CaretDown size={12} weight="bold" />
                                        )}
                                      </span>
                                    </div>

                                    <div className="shrink-0 flex items-center gap-2 sm:gap-3 text-xs">
                                      {lec.sessionStatus === 'RECORDED' && (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                          Recorded Replay
                                        </span>
                                      )}
                                      {(lec.sessionStatus === 'UPCOMING' || lec.sessionStatus === 'LIVE_NOW') && (
                                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                          {lec.scheduledAt
                                            ? `Live · ${new Date(lec.scheduledAt).toLocaleDateString('en-IN', {
                                                month: 'short',
                                                day: 'numeric',
                                              })}`
                                            : 'Upcoming Live'}
                                        </span>
                                      )}
                                      {lec.preview && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation()
                                            handleOpenPreview(lec.title, lec.videoUrl)
                                          }}
                                          className="text-xs font-bold text-[#0056D2] hover:underline cursor-pointer px-1 py-0.5 rounded hover:bg-blue-50"
                                        >
                                          Preview
                                        </button>
                                      )}
                                      <span className="text-slate-400 font-medium">{lec.duration}</span>
                                    </div>
                                  </div>

                                  {/* Expandable Lecture Description (Matches user screenshot: smooth dropdown with heading & description) */}
                                  {isLectureExpanded && (
                                    <div className="mt-2 ml-7 mr-2 p-3.5 rounded-lg bg-slate-50/90 border border-slate-100 text-xs text-slate-600 leading-relaxed space-y-2 animate-fadeIn transition-all">
                                      <p className="text-slate-700">{lec.description}</p>
                                      {lec.preview && (
                                        <div className="pt-1">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenPreview(lec.title, lec.videoUrl)}
                                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0056D2] hover:underline cursor-pointer"
                                          >
                                            <Play size={12} weight="fill" />
                                            <span>Watch Video Lecture Preview ({lec.duration})</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })}

                            {/* Practical Deliverable / Code Lab Note */}
                            {section.exercise && (
                              <div className="py-2.5 my-2 px-3 rounded-lg bg-blue-50/80 border border-blue-100 text-xs text-blue-900 flex items-start gap-2">
                                <Code size={15} className="text-[#0056D2] shrink-0 mt-0.5" />
                                <span>
                                  <strong>Deliverable:</strong> {section.exercise}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 5: "REQUIREMENTS"
                 ───────────────────────────────────────────────────────────── */}
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  Requirements
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-800 shrink-0 mt-2" />
                    <span>A computer (Windows, Mac, or Linux) with an active internet connection.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-800 shrink-0 mt-2" />
                    <span>No prior advanced programming experience required — we start from first principles.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-800 shrink-0 mt-2" />
                    <span>All tools, software, databases, and libraries used in this course are free and open source.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-800 shrink-0 mt-2" />
                    <span>Willingness to dedicate 6–8 hours per week to hands-on coding exercises and project capstones.</span>
                  </li>
                </ul>
              </div>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 6: "DESCRIPTION" (Rich Text with Show More)
                 ───────────────────────────────────────────────────────────── */}
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  Description
                </h2>

                <div
                  className={`text-xs sm:text-sm text-slate-700 leading-relaxed space-y-3 ${!descriptionExpanded ? 'line-clamp-6' : ''
                    }`}
                >
                  <p>
                    Welcome to <strong>{course.title}</strong>, an intensive career-launchpad program built specifically for aspiring engineers, graduates, and career switchers wanting to build production software.
                  </p>
                  <p>
                    Unlike generic tutorial courses that only cover theoretical syntax, this track is completely centered around <strong>building and shipping real production systems</strong>. You will design database schemas, write modular RESTful APIs, configure Docker containers, and set up continuous integration pipelines.
                  </p>
                  <p>
                    Throughout the program, senior engineering mentors from Tier-1 product tech companies review your GitHub pull requests, conduct simulated technical interviews, and guide your capstone portfolio projects so you graduate with verifiable proof of work.
                  </p>
                  <p>
                    <strong>Who this course is for:</strong>
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Aspiring professionals and graduates aiming for high-paying product company placements.</li>
                    <li>Frontend developers wanting to transition into high-scale Full Stack engineering.</li>
                    <li>Developers seeking to upskill into modern architectures, cloud deployment, and system design.</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setDescriptionExpanded(!descriptionExpanded)}
                  className="text-xs sm:text-sm font-bold text-[#0056D2] hover:underline flex items-center gap-1 cursor-pointer pt-1"
                >
                  <span>{descriptionExpanded ? 'Show less' : 'Show more'}</span>
                  {descriptionExpanded ? <CaretUp size={14} /> : <CaretDown size={14} />}
                </button>
              </div>

            </div>

            {/* ─── RIGHT COLUMN: FLOATING VIDEO & ENROLL CARD (DESKTOP) ─── */}
            <div className="hidden lg:block lg:col-span-4 relative h-full">
              <div className="sticky top-28 -mt-52 lg:-mt-64 z-20">
                <div className="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">

                  {/* Video Preview Box with Play Overlay */}
                  <div
                    onClick={() => handleOpenPreview()}
                    className="relative aspect-video w-full overflow-hidden bg-slate-900 cursor-pointer group"
                  >
                    <img
                      src={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/30 group-hover:from-black/70 transition-all flex flex-col items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-white/95 text-slate-900 shadow-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Play size={28} weight="fill" className="ml-1 text-[#0056D2]" />
                      </div>
                      <span className="text-white font-bold text-xs mt-3 tracking-wide drop-shadow">
                        Preview this course
                      </span>
                    </div>
                  </div>

                  {/* Card Content & Action Area */}
                  <div className="p-6 space-y-4">

                    {/* Price Row */}
                    <div>
                      <div className="flex items-baseline gap-3">
                        <span className="text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                          ₹{course.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-sm font-semibold text-slate-400 line-through">
                          ₹{originalPrice.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                          {discountPercent}% off
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-rose-600 flex items-center gap-1.5 mt-1.5">
                        <Clock size={14} weight="bold" />
                        <span>1 day left at this price!</span>
                      </div>
                    </div>

                    {/* Primary & Secondary Action CTAs */}
                    <div id="desktop-price-summary-enroll-btn" className="space-y-2 pt-1">
                      {IS_INFO_ONLY_MODE ? (
                        <button
                          type="button"
                          onClick={() => setDemoModalOpen(true)}
                          className="w-full py-3.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-sm shadow-md transition-all cursor-pointer text-center block"
                        >
                          Request Course Info &amp; Demo
                        </button>
                      ) : (
                        <>
                          {isEnrolled ? (
                            <Link
                              href={`/courses/${course.slug}/learn`}
                              className="w-full py-3.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer text-center flex items-center justify-center gap-2"
                            >
                              <Play size={16} weight="fill" />
                              <span>Resume Learning</span>
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={handleEnrollClick}
                              disabled={enrolling}
                              className="w-full py-3.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-sm shadow-md transition-all cursor-pointer text-center block"
                            >
                              {enrolling
                                ? 'Enrolling...'
                                : !hasOpenBatches
                                  ? 'Next Cohort Opening Soon'
                                  : 'Enroll Now'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDemoModalOpen(true)}
                            className="w-full py-2.5 px-4 rounded-lg border border-slate-900 hover:bg-slate-50 text-slate-900 font-bold text-xs transition-colors cursor-pointer text-center block"
                          >
                            Request Course Demo
                          </button>
                        </>
                      )}
                    </div>

                    <div className="text-[11px] text-center text-slate-500 font-medium">
                      30-Day Money-Back Guarantee
                    </div>

                    {/* "This course includes:" List (Udemy Reference) */}
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <h4 className="text-xs font-bold text-slate-900">This course includes:</h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        <li className="flex items-center gap-2.5">
                          <Play size={14} weight="bold" className="text-slate-600 shrink-0" />
                          <span>
                            {isLiveCourse
                              ? `${course.duration || '6–12 Months'} live classes + auto recordings`
                              : `${course.duration || '4 Months'} self-paced recorded lessons`}
                          </span>
                        </li>
                        {isLiveCourse && (selectedBatch?.scheduleSummary || course.scheduleSummary) && (
                          <li className="flex items-center gap-2.5">
                            <Clock size={14} weight="bold" className="text-slate-600 shrink-0" />
                            <span>{selectedBatch?.scheduleSummary || course.scheduleSummary}</span>
                          </li>
                        )}
                        <li className="flex items-center gap-2.5">
                          <FileText size={14} weight="bold" className="text-slate-600 shrink-0" />
                          <span>24 practical assignments &amp; labs</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <DownloadSimple size={14} weight="bold" className="text-slate-600 shrink-0" />
                          <span>Downloadable starter code &amp; PRDs</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <DeviceMobile size={14} weight="bold" className="text-slate-600 shrink-0" />
                          <span>Access on mobile and desktop</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <InfinityIcon size={14} weight="bold" className="text-slate-600 shrink-0" />
                          <span>Full lifetime access</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <Certificate size={14} weight="bold" className="text-slate-600 shrink-0" />
                          <span>Certificate of completion</span>
                        </li>
                      </ul>
                    </div>

                    {/* Share Link */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={handleShare}
                        className="hover:underline flex items-center gap-1.5 text-xs font-bold text-[#0056D2] cursor-pointer py-1"
                      >
                        <ShareNetwork size={15} />
                        <span>Share this course</span>
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* ─── FULL-WIDTH SECTIONS: "PEOPLE ALSO BOUGHT" AND BELOW ─── */}
          <div className="w-full space-y-12 mt-14 pt-12 border-t border-slate-200">
              {/* ─────────────────────────────────────────────────────────────
                  SECTION 7: "PEOPLE ALSO BOUGHT"
                 ───────────────────────────────────────────────────────────── */}
              <div className="space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  People also bought
                </h2>

                <div className="divide-y divide-slate-200 border-y border-slate-200">
                  {relatedCourses.map((rel) => {
                    const isWishlisted = Boolean(wishlist[rel.id])
                    return (
                      <div
                        key={rel.id}
                        className="py-3.5 flex items-center justify-between gap-4 group hover:bg-slate-50/70 -mx-3 px-3 rounded transition-colors"
                      >
                        <Link
                          href={`/courses/${rel.slug}`}
                          className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1"
                        >
                          <img
                            src={rel.thumbnail || '/images/courses/fullstack-web.jpg'}
                            alt={rel.title}
                            className="w-16 h-16 sm:w-20 sm:h-14 rounded object-cover shrink-0 bg-slate-100"
                            loading="lazy"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0056D2] transition-colors truncate">
                              {rel.title}
                            </h3>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-amber-500 flex items-center gap-0.5">
                                <Star size={12} weight="fill" />
                                {rel.rating}
                              </span>
                              <span>•</span>
                              <span>{rel.duration}</span>
                              <span className="hidden sm:inline">•</span>
                              <span className="hidden sm:inline">Updated Nov 2026</span>
                            </div>
                          </div>
                        </Link>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-right">
                            <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                              ₹{rel.price.toLocaleString('en-IN')}
                            </div>
                            <div className="text-[11px] text-slate-400 line-through">
                              ₹{(rel.originalPrice || rel.price * 2).toLocaleString('en-IN')}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleWishlist(rel.id)}
                            className={`p-2 rounded-full border transition-colors cursor-pointer ${isWishlisted
                              ? 'border-rose-300 bg-rose-50 text-rose-600'
                              : 'border-slate-300 text-slate-400 hover:text-slate-700 hover:border-slate-400'
                              }`}
                            title={isWishlisted ? 'Saved to Wishlist' : 'Add to Wishlist'}
                          >
                            <Heart size={16} weight={isWishlisted ? 'fill' : 'regular'} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 8: "FREQUENTLY BOUGHT TOGETHER" (Bundle Card)
                 ───────────────────────────────────────────────────────────── */}
              {relatedCourses.length >= 2 && (
                <div className="p-5 sm:p-6 rounded-xl border border-slate-200 bg-white space-y-4 shadow-2xs">
                  <h3 className="text-lg font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                    Frequently Bought Together
                  </h3>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {/* Course Thumbnails Row */}
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-14 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <img
                          src={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                          alt={course.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-xl font-bold text-slate-400">+</span>
                      <div className="w-20 h-14 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <img
                          src={relatedCourses[0].thumbnail || '/images/courses/fullstack-web.jpg'}
                          alt={relatedCourses[0].title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-xl font-bold text-slate-400">+</span>
                      <div className="w-20 h-14 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <img
                          src={relatedCourses[1].thumbnail || '/images/courses/fullstack-web.jpg'}
                          alt={relatedCourses[1].title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>

                    <div className="sm:ml-auto text-center sm:text-right">
                      <div className="text-xs text-slate-500">Total price:</div>
                      <div className="text-xl font-extrabold text-slate-900">
                        ₹{(course.price + relatedCourses[0].price + relatedCourses[1].price).toLocaleString('en-IN')}
                      </div>
                      {IS_INFO_ONLY_MODE ? (
                        <button
                          type="button"
                          onClick={() => setDemoModalOpen(true)}
                          className="mt-2 px-5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          Enquire About Tracks
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleEnrollClick}
                          className="mt-2 px-5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          Enroll All Three Tracks
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 9: "INSTRUCTOR" (Udemy Reference Profile)
                 ───────────────────────────────────────────────────────────── */}
              <section id="instructor" className="scroll-mt-36 space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  Instructor
                </h2>

                <div className="space-y-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#0056D2] hover:underline cursor-pointer">
                      {course.instructor}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Staff Software Engineer &amp; Engineering Placement Mentor
                    </p>
                  </div>

                  {/* Instructor Stats & Avatar */}
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      {course.instructorAvatar ? (
                        <img
                          src={course.instructorAvatar}
                          alt={course.instructor}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Users size={32} className="m-auto text-slate-500 mt-5" />
                      )}
                    </div>

                    <div className="space-y-1 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <Star size={14} weight="fill" className="text-amber-500" />
                        <span>4.8 Instructor Rating</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Certificate size={14} weight="duotone" className="text-blue-600" />
                        <span>{(course.reviews * 4).toLocaleString()} Reviews</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={14} weight="duotone" className="text-blue-600" />
                        <span>{(course.reviews * 18 + 5000).toLocaleString()} Learners</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Play size={14} weight="fill" className="text-blue-600" />
                        <span>6 Courses</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-2">
                    {course.instructor} is a Staff Engineer and educator with over 8 years of industry experience architecting distributed cloud systems and coaching thousands of engineers into Tier-1 product tech companies. Known for clear mental models, line-by-line code reviews, and pragmatic production engineering practices.
                  </p>
                </div>
              </section>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 10: "REVIEWS & RATING BREAKDOWN"
                 ───────────────────────────────────────────────────────────── */}
              <section id="reviews" className="scroll-mt-36 space-y-6">
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  Reviews &amp; Ratings
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  {/* Left: Overall Score */}
                  <div className="sm:col-span-4 text-center sm:text-left space-y-1">
                    <div className="text-5xl font-black text-amber-500 font-['Plus_Jakarta_Sans']">
                      {course.rating || 4.8}
                    </div>
                    <div className="flex items-center justify-center sm:justify-start text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={18} weight="fill" />
                      ))}
                    </div>
                    <div className="text-xs font-bold text-amber-600">Course Rating</div>
                  </div>

                  {/* Right: Percentage Bars */}
                  <div className="sm:col-span-8 space-y-2">
                    {REVIEWS_BREAKDOWN.map((row) => (
                      <div key={row.stars} className="flex items-center gap-2 text-xs">
                        <div className="flex items-center gap-1 w-16 text-slate-600 font-medium">
                          <span>{row.stars}</span>
                          <Star size={11} weight="fill" className="text-amber-400" />
                        </div>
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${row.percent}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-slate-500 font-medium text-[11px]">
                          {row.percent}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Write Review Prompt & Form (Only for logged-in and enrolled students) */}
                {user && isEnrolled && (
                  <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
                    {!showReviewForm ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                            <Star size={20} weight="fill" />
                          </div>
                          <div>
                            <h4 className="text-sm sm:text-base font-bold text-slate-900">
                              Share Your Student Feedback
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Share your honest experience and feedback with the community.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowReviewForm(true)}
                          className="px-5 py-2.5 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap text-center"
                        >
                          Write a Review
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleReviewSubmit} className="space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                          <div>
                            <h4 className="text-sm sm:text-base font-bold text-slate-900">
                              Write Your Course Review
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Posting as <span className="font-semibold text-slate-700">{user?.name}</span> ({user?.email})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowReviewForm(false)}
                            className="text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        {/* Interactive Star Picker */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-700">Overall Rating</label>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((starVal) => {
                                const activeStar =
                                  (reviewHoverRating !== null ? reviewHoverRating : reviewRating) >= starVal
                                return (
                                  <button
                                    key={starVal}
                                    type="button"
                                    onMouseEnter={() => setReviewHoverRating(starVal)}
                                    onMouseLeave={() => setReviewHoverRating(null)}
                                    onClick={() => setReviewRating(starVal)}
                                    className="p-1 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                                  >
                                    <Star size={24} weight={activeStar ? 'fill' : 'regular'} />
                                  </button>
                                )
                              })}
                            </div>
                            <span className="text-xs font-bold text-amber-600 ml-1">
                              {reviewRating === 5
                                ? '5 Stars - Excellent'
                                : reviewRating === 4
                                ? '4 Stars - Very Good'
                                : reviewRating === 3
                                ? '3 Stars - Average'
                                : reviewRating === 2
                                ? '2 Stars - Fair'
                                : '1 Star - Poor'}
                            </span>
                          </div>
                        </div>

                        {/* Review Content Textarea */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-700">Your Review</label>
                          <textarea
                            rows={3}
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            placeholder="Tell other students what you liked about the syllabus, instructors, assignments, and real-world projects..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                          />
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setShowReviewForm(false)}
                            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={reviewSubmitting || !reviewText.trim()}
                            className="px-5 py-2 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {reviewSubmitting ? 'Publishing...' : 'Publish Review'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Verified Reviews Cards */}
                <div className="space-y-4 pt-2">
                  <h3 className="text-base font-bold text-slate-900">Reviews ({reviewsList.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {reviewsList.map((rev, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-[#0056D2] text-white font-bold text-xs flex items-center justify-center">
                              {rev.initials}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900">{rev.name}</span>
                                {rev.isUserReview && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                                    Your Review
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400">{rev.date}</div>
                            </div>
                          </div>
                          <div className="flex items-center text-amber-400">
                            {[...Array(rev.rating)].map((_, i) => (
                              <Star key={i} size={13} weight="fill" />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{rev.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* ─────────────────────────────────────────────────────────────
                  SECTION 11: "FREQUENTLY ASKED QUESTIONS"
                 ───────────────────────────────────────────────────────────── */}
              <section id="faqs" className="scroll-mt-36 space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                  Frequently asked questions
                </h2>

                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 bg-white">
                  {COURSE_FAQS.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx
                    return (
                      <div key={idx}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="w-full flex items-center justify-between p-4 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer"
                        >
                          <span className="text-xs sm:text-sm font-bold text-slate-900 pr-3">
                            {faq.q}
                          </span>
                          {isOpen ? (
                            <CaretUp size={16} className="text-slate-500 shrink-0" />
                          ) : (
                            <CaretDown size={16} className="text-slate-500 shrink-0" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="p-4 bg-slate-50/50 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
          </div>
        </div>
      </main>

      <Footer />

      {/* ════════════════════════════════════════════════════════════════
          VIDEO PREVIEW MODAL
         ════════════════════════════════════════════════════════════════ */}
      {previewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="bg-[#1C1D1F] text-white w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl border border-white/10 flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div className="min-w-0 pr-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">
                    Course Preview
                  </span>
                  {!USE_DEMO_VIDEO && isAwsS3Course(course) && (
                    <span className="bg-amber-500/90 text-black text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wide">
                      AWS S3 Stream
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  {previewLectureTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            {/* Video Player Area */}
            <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
              <video
                key={previewVideoUrl || getCoursePreviewVideo(course)}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain"
                poster={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                src={previewVideoUrl || getCoursePreviewVideo(course)}
              >
                Your browser does not support HTML5 video preview.
              </video>
            </div>

            {/* Modal Footer / Sample Lecture Switcher & Enroll CTA */}
            <div className="p-4 sm:p-5 bg-[#141517] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-300">
                <span className="font-bold text-white block">Ready to unlock all {totalLectures} lectures?</span>
                <span>Get hands-on mentorship, code reviews, and career certificates.</span>
              </div>

              <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewModalOpen(false)
                    if (IS_INFO_ONLY_MODE) {
                      setDemoModalOpen(true)
                    } else {
                      handleEnrollClick()
                    }
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-xs sm:text-sm transition-all shadow-sm cursor-pointer whitespace-nowrap"
                >
                  {IS_INFO_ONLY_MODE
                    ? 'Request Course Info & Demo'
                    : `Enroll Now — ₹${course.price.toLocaleString('en-IN')}`}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Demo Booking Modal */}
      <DemoBookingModal
        isOpen={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        initialCourse={course.title}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        courseTitle={course.title}
      />
    </div>
  )
}
