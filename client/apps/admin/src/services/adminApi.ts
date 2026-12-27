import {
  Event,
  Enquiry,
  PresignedUploadResponse,
  Course,
  CourseBatch,
  ClassSession,
  DemoRequest,
  StoreCategory,
  StoreProduct,
  StoreOrder,
  StoreMetrics,
  StoreOrderStatus,
  StoreProductType,
} from '@careercatch/shared-types'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
const API_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '')
const WEBSITE_ORIGIN = (
  import.meta.env.VITE_WEBSITE_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : 'https://career-catch-main-1-self.vercel.app')
).replace(/\/+$/, '')

export function resolveAdminAssetUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/api/v1/')) return `${API_ORIGIN}${trimmed}`
  if (trimmed.startsWith('/uploads/')) {
    return `${API_BASE}/uploads/file/${encodeURIComponent(trimmed.replace(/^\/uploads\//, ''))}`
  }
  if (trimmed.startsWith('/images/admin-')) return trimmed
  if (trimmed.startsWith('/')) return `${WEBSITE_ORIGIN}${trimmed}`
  return trimmed
}

const ADMIN_TOKEN_KEY = 'careercatch_admin_token'

function getStoredAdminToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(ADMIN_TOKEN_KEY)
}

function setStoredAdminToken(token?: string | null) {
  if (typeof window === 'undefined' || !token) return
  localStorage.setItem(ADMIN_TOKEN_KEY, token)
}

function clearStoredAdminToken() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(ADMIN_TOKEN_KEY)
}

function getAdminReadHeaders(): Record<string, string> {
  const token = getStoredAdminToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function getAdminMutationHeaders(): Record<string, string> {
  return {
    ...getAdminReadHeaders(),
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  }
}

export class AdminApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
  }
}

async function parseAdminJson<T = any>(res: Response, fallbackMessage: string): Promise<T> {
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new AdminApiError(data?.message || fallbackMessage, res.status)
  }
  return data as T
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'STUDENT'
  avatar?: string | null
}

export interface StudentListItem {
  id: string
  name: string
  email: string
  avatar?: string | null
  createdAt: string
  studentProfile?: {
    phone?: string | null
    college?: string | null
    education?: string | null
    graduationYear?: number | null
    skills?: string[]
    _count?: { eventRegistrations: number }
  } | null
  enrollments: {
    total: number
    active: number
    completed: number
  }
}

export interface StudentDetail {
  id: string
  name: string
  email: string
  avatar?: string | null
  createdAt: string
  studentProfile?: {
    phone?: string | null
    education?: string | null
    college?: string | null
    graduationYear?: number | null
    currentRole?: string | null
    learningGoal?: string | null
    desiredRoles?: string[]
    interestedCourse?: string | null
    bio?: string | null
    resumeUrl?: string | null
    skills: string[]
    eventRegistrations?: Array<{
      id: string
      eventId: string
      createdAt: string
      event: {
        id: string
        title: string
        slug: string
        eventDate: string
        duration: string
        location: string
      }
    }>
  } | null
  enrollments: Array<{
    id: number
    studentName: string
    email: string
    phone: string
    courseId: number
    status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED'
    paymentId?: string | null
    amount?: number | null
    createdAt: string
    course: {
      id: number
      title: string
      slug: string
      category: string
      duration: string
      thumbnail?: string | null
      isArchived?: boolean
    }
  }>
}

export interface EnrollmentItem {
  id: number
  studentName: string
  email: string
  phone: string
  courseId: number
  batchId?: number | null
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED'
  paymentId?: string | null
  amount?: number | null
  createdAt: string
  batch?: {
    id: number
    name: string
    status: string
  } | null
  course: {
    id: number
    title: string
    slug: string
    category: string
    thumbnail?: string | null
    isArchived?: boolean
    deliveryMode?: 'LIVE' | 'RECORDED'
  }
}

export interface AuditLogItem {
  id: number
  action: string
  entity: string
  entityId?: string | null
  actorId: string
  actorEmail: string
  details?: any
  ipAddress?: string | null
  createdAt: string
}

export interface PaginatedResult<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export const adminApi = {
  async getMe(): Promise<AdminUser> {
    const res = await fetch(`${API_BASE}/auth/admin/me`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
    })
    if (res.status === 401) {
      clearStoredAdminToken()
    }
    const data = await parseAdminJson(res, 'Session verification failed')
    return data.data
  },

  async login(email: string, password: string): Promise<AdminUser> {
    const res = await fetch(`${API_BASE}/auth/admin/login`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })
    const data = await parseAdminJson(res, 'Login failed')
    setStoredAdminToken(data.data?.token)
    return data.data.user
  },

  async logout(): Promise<void> {
    try {
      const res = await fetch(`${API_BASE}/auth/admin/logout`, {
        method: 'POST',
        headers: getAdminMutationHeaders(),
        credentials: 'include',
      })
      await parseAdminJson(res, 'Logout failed')
    } finally {
      clearStoredAdminToken()
    }
  },

  async listEvents(signal?: AbortSignal): Promise<Event[]> {
    const res = await fetch(`${API_BASE}/events?publishedOnly=false`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load events')
    return data.data || []
  },

  async createEvent(eventData: Partial<Event>): Promise<Event> {
    const res = await fetch(`${API_BASE}/events`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(eventData),
    })
    const data = await parseAdminJson(res, 'Failed to create event')
    return data.data
  },

  async updateEvent(id: string, eventData: Partial<Event>): Promise<Event> {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      method: 'PUT',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(eventData),
    })
    const data = await parseAdminJson(res, 'Failed to update event')
    return data.data
  },

  async deleteEvent(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      method: 'DELETE',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
    })
    await parseAdminJson(res, 'Failed to delete event')
  },

  async togglePublish(id: string, isPublished: boolean): Promise<Event> {
    const res = await fetch(`${API_BASE}/events/${id}/publish`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ isPublished }),
    })
    const data = await parseAdminJson(res, 'Failed to update event status')
    return data.data
  },

  async getPresignedUploadUrl(fileName: string, fileType: string, folder = 'events'): Promise<PresignedUploadResponse> {
    const res = await fetch(`${API_BASE}/uploads/presigned-url`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ fileName, fileType, folder, fileSize: 4 * 1024 * 1024 }),
    })
    const data = await parseAdminJson(res, 'Failed to get upload URL')
    return data.data
  },

  async uploadFile(uploadUrl: string, file: File): Promise<void> {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    })
    if (!res.ok) {
      throw new AdminApiError('Failed to upload file', res.status)
    }
  },

  async listEnquiries(
    query?: { page?: number; limit?: number; search?: string; status?: string },
    signal?: AbortSignal
  ): Promise<PaginatedResult<Enquiry>> {
    const params = new URLSearchParams()
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    if (query?.search) params.set('search', query.search)
    if (query?.status && query.status !== 'ALL') params.set('status', query.status)

    const res = await fetch(`${API_BASE}/enquiries?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load inquiries')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 100, totalPages: 1 },
    }
  },

  async listAuditLogs(
    query?: { page?: number; limit?: number; search?: string; entity?: string; action?: string },
    signal?: AbortSignal
  ): Promise<PaginatedResult<AuditLogItem>> {
    const params = new URLSearchParams()
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    if (query?.search) params.set('search', query.search)
    if (query?.entity && query.entity !== 'ALL') params.set('entity', query.entity)
    if (query?.action && query.action !== 'ALL') params.set('action', query.action)

    const res = await fetch(`${API_BASE}/audit-logs?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load audit logs')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 25, totalPages: 1 },
    }
  },

  async updateEnquiryStatus(id: number, status: string, notes?: string): Promise<void> {
    const res = await fetch(`${API_BASE}/enquiries/${id}`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ status, notes }),
    })
    await parseAdminJson(res, 'Failed to update enquiry')
  },

  async listCourses(signal?: AbortSignal): Promise<PaginatedResult<Course>> {
    const res = await fetch(`${API_BASE}/courses?publishedOnly=false&limit=100`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load courses')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 100, totalPages: 1 },
    }
  },

  async getCourse(idOrSlug: string | number, signal?: AbortSignal): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses/${idOrSlug}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to fetch course')
    return data.data
  },

  async getCourseAdmin(id: number, signal?: AbortSignal): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses/${id}/admin`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to fetch admin course details')
    return data.data
  },

  async createBatch(
    courseId: number,
    payload: {
      name: string
      startDate: string
      endDate: string
      scheduleSummary: string
      capacity?: number | null
      status?: string
      isEnrollmentOpen?: boolean
    }
  ): Promise<CourseBatch> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/batches`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to create batch')
    return data.data
  },

  async updateBatch(
    courseId: number,
    batchId: number,
    payload: Partial<{
      name: string
      startDate: string
      endDate: string
      scheduleSummary: string
      capacity: number | null
      status: string
      isEnrollmentOpen: boolean
    }>
  ): Promise<CourseBatch> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/batches/${batchId}`, {
      method: 'PUT',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to update batch')
    return data.data
  },

  async deleteBatch(courseId: number, batchId: number): Promise<void> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/batches/${batchId}`, {
      method: 'DELETE',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
    })
    await parseAdminJson(res, 'Failed to delete batch')
  },

  async createSession(
    courseId: number,
    payload: Partial<ClassSession> & { moduleTitle: string; title: string }
  ): Promise<ClassSession> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/sessions`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to create class session')
    return data.data
  },

  async updateSession(
    courseId: number,
    sessionId: number,
    payload: Partial<ClassSession>
  ): Promise<ClassSession> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/sessions/${sessionId}`, {
      method: 'PUT',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to update class session')
    return data.data
  },

  async deleteSession(courseId: number, sessionId: number): Promise<void> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/sessions/${sessionId}`, {
      method: 'DELETE',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
    })
    await parseAdminJson(res, 'Failed to delete class session')
  },

  async markSessionRecorded(
    courseId: number,
    sessionId: number,
    payload?: { recordingUrl?: string | null; notesUrl?: string | null }
  ): Promise<ClassSession> {
    const res = await fetch(`${API_BASE}/courses/${courseId}/sessions/${sessionId}/mark-recorded`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload || {}),
    })
    const data = await parseAdminJson(res, 'Failed to mark session as recorded')
    return data.data
  },

  async createCourse(courseData: Partial<Course>): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(courseData),
    })
    const data = await parseAdminJson(res, 'Failed to create course')
    return data.data
  },

  async updateCourse(id: number, courseData: Partial<Course>): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses/${id}`, {
      method: 'PUT',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(courseData),
    })
    const data = await parseAdminJson(res, 'Failed to update course')
    return data.data
  },

  async deleteCourse(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/courses/${id}`, {
      method: 'DELETE',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
    })
    await parseAdminJson(res, 'Failed to delete course')
  },

  async toggleCoursePublish(id: number, isPublished: boolean): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses/${id}/publish`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ isPublished }),
    })
    const data = await parseAdminJson(res, 'Failed to update course publish status')
    return data.data
  },

  async archiveCourse(id: number, isArchived: boolean): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses/${id}/archive`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ isArchived }),
    })
    const data = await parseAdminJson(res, 'Failed to update course archive status')
    return data.data
  },

  async listStudents(
    query?: { page?: number; limit?: number; search?: string },
    signal?: AbortSignal
  ): Promise<PaginatedResult<StudentListItem>> {
    const params = new URLSearchParams()
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    if (query?.search) params.set('search', query.search)

    const res = await fetch(`${API_BASE}/students?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load students')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 100, totalPages: 1 },
    }
  },

  async getStudentById(id: string, signal?: AbortSignal): Promise<StudentDetail> {
    const res = await fetch(`${API_BASE}/students/${id}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to fetch student details')
    return data.data
  },

  async listEnrollments(
    query?: { page?: number; limit?: number; search?: string; status?: string },
    signal?: AbortSignal
  ): Promise<PaginatedResult<EnrollmentItem>> {
    const params = new URLSearchParams()
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    if (query?.search) params.set('search', query.search)
    if (query?.status && query.status !== 'ALL') params.set('status', query.status)

    const res = await fetch(`${API_BASE}/students/admin/enrollments?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load enrollments')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 100, totalPages: 1 },
    }
  },

  async updateEnrollmentStatus(id: number, status: string): Promise<EnrollmentItem> {
    const res = await fetch(`${API_BASE}/students/admin/enrollments/${id}/status`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ status }),
    })
    const data = await parseAdminJson(res, 'Failed to update enrollment status')
    return data.data
  },

  async listDemos(
    query?: { page?: number; limit?: number; search?: string; status?: string },
    signal?: AbortSignal
  ): Promise<PaginatedResult<DemoRequest>> {
    const params = new URLSearchParams()
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    if (query?.search) params.set('search', query.search)
    if (query?.status && query.status !== 'ALL') params.set('status', query.status)

    const res = await fetch(`${API_BASE}/demos?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load demo requests')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 100, totalPages: 1 },
    }
  },

  async updateDemoStatus(id: number, payload: { status?: string; notes?: string; assignedTo?: string }): Promise<DemoRequest> {
    const res = await fetch(`${API_BASE}/demos/${id}/status`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to update demo booking')
    return data.data
  },

  async enrollStudent(payload: {
    email: string
    courseId: number
    batchId?: number
    studentName?: string
    phone?: string
    enquiryId?: number
  }) {
    const res = await fetch(`${API_BASE}/students/admin/enroll`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    return parseAdminJson(res, 'Failed to enroll student')
  },

  // ─── CareerCatch Store Management ───────────────────────────────────────
  async getStoreMetrics(signal?: AbortSignal): Promise<StoreMetrics> {
    const res = await fetch(`${API_BASE}/store/admin/metrics`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load store metrics')
    return data.data
  },

  async listStoreCategories(signal?: AbortSignal): Promise<StoreCategory[]> {
    const res = await fetch(`${API_BASE}/store/admin/categories`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load store categories')
    return data.data || []
  },

  async createStoreCategory(payload: {
    name: string
    slug: string
    description?: string | null
    imageUrl?: string | null
    sortOrder?: number
    isActive?: boolean
  }): Promise<StoreCategory> {
    const res = await fetch(`${API_BASE}/store/admin/categories`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to create category')
    return data.data
  },

  async updateStoreCategory(
    id: number,
    payload: Partial<{
      name: string
      slug: string
      description: string | null
      imageUrl: string | null
      sortOrder: number
      isActive: boolean
    }>
  ): Promise<StoreCategory> {
    const res = await fetch(`${API_BASE}/store/admin/categories/${id}`, {
      method: 'PUT',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to update category')
    return data.data
  },

  async deleteStoreCategory(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/store/admin/categories/${id}`, {
      method: 'DELETE',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
    })
    await parseAdminJson(res, 'Failed to delete category')
  },

  async listStoreProducts(
    query?: { search?: string; categoryId?: string; status?: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<PaginatedResult<StoreProduct>> {
    const params = new URLSearchParams()
    if (query?.search?.trim()) params.set('search', query.search.trim())
    if (query?.categoryId && query.categoryId !== 'ALL') params.set('categoryId', query.categoryId)
    if (query?.status && query.status !== 'ALL') params.set('status', query.status)
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))

    const res = await fetch(`${API_BASE}/store/admin/products?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load store products')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 50, totalPages: 1 },
    }
  },

  async createStoreProduct(payload: {
    title: string
    slug: string
    shortDescription?: string | null
    description: string
    categoryId: number
    sku?: string | null
    productType: StoreProductType
    price: number
    compareAtPrice?: number | null
    stockQuantity: number
    images: string[]
    thumbnailUrl?: string | null
    highlights: string[]
    authorOrBrand?: string | null
    isPublished: boolean
    isFeatured: boolean
  }): Promise<StoreProduct> {
    const res = await fetch(`${API_BASE}/store/admin/products`, {
      method: 'POST',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to create product')
    return data.data
  },

  async updateStoreProduct(
    id: number,
    payload: Partial<{
      title: string
      slug: string
      shortDescription: string | null
      description: string
      categoryId: number
      sku: string | null
      productType: StoreProductType
      price: number
      compareAtPrice: number | null
      stockQuantity: number
      images: string[]
      thumbnailUrl: string | null
      highlights: string[]
      authorOrBrand: string | null
      isPublished: boolean
      isFeatured: boolean
    }>
  ): Promise<StoreProduct> {
    const res = await fetch(`${API_BASE}/store/admin/products/${id}`, {
      method: 'PUT',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to update product')
    return data.data
  },

  async toggleStoreProductPublish(id: number, isPublished: boolean): Promise<StoreProduct> {
    const res = await fetch(`${API_BASE}/store/admin/products/${id}/publish`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify({ isPublished }),
    })
    const data = await parseAdminJson(res, 'Failed to update publish state')
    return data.data
  },

  async deleteStoreProduct(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/store/admin/products/${id}`, {
      method: 'DELETE',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
    })
    await parseAdminJson(res, 'Failed to delete product')
  },

  async listStoreOrders(
    query?: { search?: string; status?: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<PaginatedResult<StoreOrder>> {
    const params = new URLSearchParams()
    if (query?.search?.trim()) params.set('search', query.search.trim())
    if (query?.status && query.status !== 'ALL') params.set('status', query.status)
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))

    const res = await fetch(`${API_BASE}/store/admin/orders?${params.toString()}`, {
      credentials: 'include',
      headers: getAdminReadHeaders(),
      signal,
    })
    const data = await parseAdminJson(res, 'Failed to load store orders')
    return {
      data: data.data || [],
      meta: data.meta || { total: (data.data || []).length, page: 1, limit: 25, totalPages: 1 },
    }
  },

  async updateStoreOrderStatus(
    id: number,
    payload: { status: StoreOrderStatus; paymentStatus?: 'DEMO_SIMULATED' | 'UNPAID' | 'REFUNDED' }
  ): Promise<StoreOrder> {
    const res = await fetch(`${API_BASE}/store/admin/orders/${id}/status`, {
      method: 'PATCH',
      headers: getAdminMutationHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseAdminJson(res, 'Failed to update order status')
    return data.data
  },
}
