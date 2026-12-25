// CareerCatch Domain Models & Shared TypeScript Interfaces

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'STUDENT'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  avatar?: string | null
  createdAt?: Date | string
  updatedAt?: Date | string
}

export interface StudentProfile {
  id: string
  userId: string
  phone: string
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
  onboardingCompleted?: boolean
  registeredEvents?: string[]
}

export type CourseDeliveryMode = 'LIVE' | 'RECORDED'

export type BatchStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'

export type ClassSessionStatus = 'UPCOMING' | 'LIVE_NOW' | 'RECORDED' | 'CANCELLED'

export interface CourseBatch {
  id: number
  courseId: number
  name: string
  startDate: string | Date
  endDate: string | Date
  scheduleSummary: string
  capacity?: number | null
  enrolledCount?: number
  status: BatchStatus
  isEnrollmentOpen: boolean
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface ClassSession {
  id: number
  courseId: number
  batchId?: number | null
  sessionNumber: number
  moduleTitle: string
  title: string
  description?: string | null
  scheduledAt?: string | Date | null
  durationMinutes: number
  status: ClassSessionStatus
  isFreePreview: boolean
  recordingUrl?: string | null
  recordedAt?: string | Date | null
  streamRoomRef?: string | null
  notesUrl?: string | null
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface Course {
  id: number
  title: string
  category: string
  instructor: string
  instructorAvatar?: string | null
  thumbnail?: string | null
  rating: number
  reviews: number
  duration: string
  durationMonths?: number | null
  deliveryMode?: CourseDeliveryMode
  scheduleSummary?: string | null
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  price: number
  originalPrice: number
  slug?: string
  description?: string | null
  isPublished?: boolean
  isArchived?: boolean
  syllabus?: any
  partner?: string | null
  partnerLogo?: string | null
  certificateType?: string | null
  skills?: string[]
  batches?: CourseBatch[]
  sessions?: ClassSession[]
  recordedCount?: number
  upcomingCount?: number
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface Mentor {
  id?: number
  name: string
  role: string
  company: string
  experience: string
  avatar: string
  linkedin?: string
  bio?: string
  tags?: string[]
}

export interface Testimonial {
  id?: number
  name: string
  role: string
  company: string
  avatar: string
  text?: string
  quote?: string
  rating: number
  featured?: boolean
  hike?: string
}

export interface FAQItem {
  id?: number
  q: string
  a: string
  category?: string
}

export interface Project {
  id?: number
  title?: string
  name?: string
  description?: string
  tags: string[]
  metrics?: string
  difficulty?: 'Beginner' | 'Intermediate' | 'Production Grade'
  image?: string
  img?: string
  githubUrl?: string
  liveUrl?: string
}

export interface HiringPartner {
  id?: number
  name: string
  logo?: string
  tier?: 'tier1' | 'tier2' | 'unicorn'
}

export interface EventCategory {
  id: string
  name: string
  slug: string
  description?: string | null
}

export interface Event {
  id: string
  title: string
  slug: string
  description: string
  categoryId: string
  categoryName?: string
  speakerName: string
  speakerRole: string
  speakerCompany: string
  speakerAvatar?: string | null
  bannerUrl?: string | null
  eventDate: Date | string
  duration: string
  location: string // e.g. "Online (Zoom)", "Bangalore Hub"
  capacity?: number | null
  registeredCount: number
  isPublished: boolean
  isFeatured: boolean
  tags: string[]
  createdAt?: Date | string
  updatedAt?: Date | string
}

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'INTERESTED' | 'ENROLLED' | 'NOT_INTERESTED' | 'FOLLOW_UP'

export interface Enquiry {
  id: number
  fullName: string
  email: string
  phone: string
  course?: string | null
  college?: string | null
  currentYear?: string | null
  message?: string | null
  source?: string | null
  status: EnquiryStatus
  notes?: string | null
  assignedTo?: string | null
  followUpDate?: Date | string | null
  createdAt: Date | string
  updatedAt?: Date | string
}

export interface PresignedUploadResponse {
  uploadUrl: string
  fileKey: string
  fileUrl: string
}

export type DemoRequestStatus = 'PENDING' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'

export interface DemoRequest {
  id: number
  fullName: string
  email: string
  phone: string
  college?: string | null
  courseInterest?: string | null
  preferredDate?: Date | string | null
  preferredTime?: string | null
  message?: string | null
  status: DemoRequestStatus
  notes?: string | null
  assignedTo?: string | null
  createdAt: Date | string
  updatedAt?: Date | string
}

export interface LearningPathCourse {
  id: number
  learningPathId: number
  courseId: number
  sortOrder: number
  isMandatory: boolean
  notes?: string | null
  course?: Course
}

export interface LearningPath {
  id: number
  title: string
  slug: string
  description: string
  icon?: string | null
  outcome?: string | null
  duration: string
  sortOrder: number
  isPublished: boolean
  courses?: LearningPathCourse[]
  createdAt: Date | string
  updatedAt?: Date | string
}

// ─── CareerCatch Store Models ────────────────────────────────────────
export type StoreProductType = 'DIGITAL' | 'PHYSICAL'

export type StoreOrderStatus =
  | 'DEMO_PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'

export type StorePaymentStatus = 'DEMO_SIMULATED' | 'UNPAID' | 'REFUNDED'

export interface StoreCategory {
  id: number
  name: string
  slug: string
  description?: string | null
  imageUrl?: string | null
  sortOrder: number
  isActive: boolean
  productCount?: number
  createdAt?: Date | string
  updatedAt?: Date | string
}

export interface StoreProduct {
  id: number
  title: string
  slug: string
  shortDescription?: string | null
  description: string
  categoryId: number
  category?: Pick<StoreCategory, 'id' | 'name' | 'slug'>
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
  createdAt?: Date | string
  updatedAt?: Date | string
}

export interface StoreCartItem {
  id?: number
  productId: number
  quantity: number
  product: StoreProduct
  lineTotal: number
}

export interface StoreCartSummary {
  items: StoreCartItem[]
  itemCount: number
  subtotal: number
  shippingAmount: number
  taxAmount: number
  totalAmount: number
  requiresShipping: boolean
}

export interface StoreOrderItem {
  id: number
  orderId?: number
  productId?: number | null
  productTitle: string
  productSlug: string
  productImage?: string | null
  productType: StoreProductType
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface StoreOrder {
  id: number
  orderNumber: string
  userId?: string | null
  customerName: string
  customerEmail: string
  customerPhone: string
  shippingAddress?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  notes?: string | null
  subtotal: number
  taxAmount: number
  shippingAmount: number
  totalAmount: number
  status: StoreOrderStatus
  paymentStatus: StorePaymentStatus
  paymentMethod: string
  isDemoOrder: boolean
  items: StoreOrderItem[]
  createdAt: Date | string
  updatedAt?: Date | string
}

export interface StoreMetrics {
  totalProducts: number
  publishedProducts: number
  lowStockProducts: number
  totalCategories: number
  totalOrders: number
  demoRevenue: number
  ordersByStatus: Record<string, number>
  recentOrders: StoreOrder[]
}
