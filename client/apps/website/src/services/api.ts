import {
  Course,
  CourseBatch,
  ClassSession,
  Mentor,
  FAQItem,
  Testimonial,
  Project,
  LearningPath,
  StudentProfile,
  DemoRequest,
} from '@careercatch/shared-types'
import { COURSES, MENTORS, FAQS, TESTIMONIALS, PROJECTS } from '@/lib/constants'

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '')

export function resolveWebsiteAssetUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/api/v1/')) return `${API_ORIGIN}${trimmed}`
  if (trimmed.startsWith('/uploads/')) {
    return `${API_BASE_URL}/uploads/file/${encodeURIComponent(trimmed.replace(/^\/uploads\//, ''))}`
  }
  return trimmed
}

const CLIENT_CACHE_TTL_MS = 60_000
const clientCache = new Map<string, { value: unknown; expiresAt: number }>()
const inFlightRequests = new Map<string, Promise<unknown>>()

function withClientCache<T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
  if (typeof window === 'undefined') {
    return fetcher()
  }

  const now = Date.now()
  const cached = clientCache.get(key)
  if (cached && cached.expiresAt > now) {
    return Promise.resolve(cached.value as T)
  }

  const pending = inFlightRequests.get(key)
  if (pending) {
    return pending as Promise<T>
  }

  const promise = fetcher()
    .then((result) => {
      clientCache.set(key, { value: result, expiresAt: Date.now() + ttlMs })
      return result
    })
    .finally(() => {
      inFlightRequests.delete(key)
    })

  inFlightRequests.set(key, promise)
  return promise
}

export interface CourseWorkspaceData {
  course: Course
  enrollment: {
    id: number
    courseId: number
    batchId?: number | null
    status: string
    studentName: string
    email: string
    createdAt: string
    updatedAt: string
  }
  batch: CourseBatch | null
  sessions: ClassSession[]
}

export interface UpcomingClassItem extends ClassSession {
  course: {
    id: number
    title: string
    slug: string
    category: string
    instructor: string
    deliveryMode?: 'LIVE' | 'RECORDED'
    thumbnail?: string | null
  }
  batch: {
    id: number
    name: string
    scheduleSummary: string
  } | null
}

async function fetchWithFallback<T>(endpoint: string, fallbackData: T): Promise<T> {
  return withClientCache(`fallback:${endpoint}`, CLIENT_CACHE_TTL_MS, async () => {
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        next: { revalidate: 60 },
        headers: { 'Content-Type': 'application/json' },
      })
      if (!res.ok) {
        console.warn(`[api] ${endpoint} returned HTTP ${res.status}; using fallback data`)
        return fallbackData
      }
      const json = await res.json()
      return (json.data ?? json) as T
    } catch (err) {
      console.warn(`[api] ${endpoint} failed; using fallback data`, err)
      return fallbackData
    }
  })
}
export function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('careercatch_student_token')
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
  }
  return headers
}

export const apiService = {
  // ─── Public Content ───────────────────────────────────────────────
  async getCourses(): Promise<Course[]> {
    return fetchWithFallback<Course[]>('/courses?limit=100', COURSES)
  },

  async getCourseBySlug(slug: string): Promise<Course | null> {
    return withClientCache(`course:${slug}`, CLIENT_CACHE_TTL_MS, async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/courses/${slug}`, {
          next: { revalidate: 60 },
          headers: { 'Content-Type': 'application/json' },
        })
        if (!res.ok) {
          const found = COURSES.find((c) => String(c.id) === slug || c.slug === slug)
          return found || null
        }
        const json = await res.json()
        return json.data
      } catch {
        return COURSES.find((c) => String(c.id) === slug || c.slug === slug) || null
      }
    })
  },

  async getMentors(): Promise<Mentor[]> {
    return fetchWithFallback<Mentor[]>('/content/mentors', MENTORS)
  },

  async getTestimonials(): Promise<Testimonial[]> {
    return fetchWithFallback<Testimonial[]>('/content/testimonials', TESTIMONIALS)
  },

  async getFAQs(): Promise<FAQItem[]> {
    return fetchWithFallback<FAQItem[]>('/content/faqs', FAQS)
  },

  async getProjects(): Promise<Project[]> {
    return fetchWithFallback<Project[]>('/content/projects', PROJECTS)
  },

  async getLearningPaths(): Promise<LearningPath[]> {
    return fetchWithFallback<LearningPath[]>('/learning-paths', [])
  },

  // ─── Lead & Demo Ingestion ────────────────────────────────────────
  async submitEnquiry(data: {
    fullName: string
    email: string
    phone: string
    college?: string
    currentYear?: string
    course?: string
    message?: string
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE_URL}/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to submit enquiry')
    }
    return json
  },

  async submitDemoRequest(data: {
    fullName: string
    email: string
    phone: string
    college?: string
    courseInterest?: string
    preferredDate?: string
    preferredTime?: string
    message?: string
  }): Promise<{ success: boolean; message: string; data: DemoRequest }> {
    const res = await fetch(`${API_BASE_URL}/demos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to submit demo request')
    }
    return json
  },

  // ─── Authenticated Student Endpoints ──────────────────────────────
  async getStudentProfile(): Promise<StudentProfile & { user: { name: string; email: string; avatar?: string } }> {
    const res = await fetch(`${API_BASE_URL}/students/me`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to fetch student profile')
    }
    return json.data
  },

  async updateStudentProfile(data: Partial<StudentProfile>): Promise<StudentProfile> {
    const res = await fetch(`${API_BASE_URL}/students/me/profile`, {
      method: 'PUT',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to update student profile')
    }
    return json.data
  },


  async getStudentCourses(): Promise<{
    all: Record<string, unknown>[]
    ongoing: Record<string, unknown>[]
    completed: Record<string, unknown>[]
    certificates: Record<string, unknown>[]
    demoBookings: Record<string, unknown>[]
  }> {
    const res = await fetch(`${API_BASE_URL}/students/me/courses`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to fetch student courses')
    }
    return json.data || { all: [], ongoing: [], completed: [], certificates: [], demoBookings: [] }
  },

  async enrollInCourse(
    courseId: number,
    paymentData?: {
      amount?: number
      paymentId?: string
      phone?: string
      studentName?: string
      paymentMethod?: string
      batchId?: number
    }
  ): Promise<unknown> {
    const res = await fetch(`${API_BASE_URL}/students/me/enroll/${courseId}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData || {}),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to enroll in course')
    }
    return json.data
  },

  async getCourseWorkspace(idOrSlug: string): Promise<CourseWorkspaceData> {
    const res = await fetch(`${API_BASE_URL}/students/courses/${encodeURIComponent(idOrSlug)}/workspace`, {
      cache: 'no-store',
      credentials: 'include',
      headers: getAuthHeaders(),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      const err = new Error(json?.message || 'Enrollment required to access this course workspace') as Error & {
        status?: number
      }
      err.status = res.status
      throw err
    }
    return json.data as CourseWorkspaceData
  },

  async getUpcomingClasses(): Promise<UpcomingClassItem[]> {
    const res = await fetch(`${API_BASE_URL}/students/upcoming-classes`, {
      cache: 'no-store',
      credentials: 'include',
      headers: getAuthHeaders(),
    })
    if (!res.ok) return []
    const json = await res.json().catch(() => null)
    return Array.isArray(json?.data) ? (json.data as UpcomingClassItem[]) : []
  },

  async completeCourse(enrollmentId: number): Promise<unknown> {
    const res = await fetch(`${API_BASE_URL}/students/me/courses/${enrollmentId}/complete`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to complete course')
    }
    return json.data
  },

  async checkEmail(email: string): Promise<{ exists: boolean; name?: string | null }> {
    const res = await fetch(`${API_BASE_URL}/auth/student/check-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Failed to check email')
    }
    return json.data
  },

  async googleSso(params: { credential?: string; accessToken?: string }): Promise<unknown> {
    const res = await fetch(`${API_BASE_URL}/auth/student/google-sso`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    const json = await res.json()
    if (!res.ok) {
      throw new Error(json.message || 'Google SSO failed')
    }
    return json.data
  },
}

