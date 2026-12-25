import { z } from 'zod'

// ─── Authentication Schemas ──────────────────────────────────────────
export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const registerStudentSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional().or(z.literal('')),
  education: z.string().optional(),
  college: z.string().optional(),
  graduationYear: z.number().int().optional(),
})

// ─── Event Schemas ───────────────────────────────────────────────────
export const eventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  categoryId: z.string().min(1, 'Category is required'),
  speakerName: z.string().min(2, 'Speaker name is required'),
  speakerRole: z.string().min(2, 'Speaker role is required'),
  speakerCompany: z.string().min(1, 'Speaker company is required'),
  speakerAvatar: z.string().url().optional().or(z.literal('')),
  bannerUrl: z.string().url().optional().or(z.literal('')),
  eventDate: z.string().min(1, 'Event date and time is required'),
  duration: z.string().min(1, 'Duration is required'),
  location: z.string().min(1, 'Location is required (e.g. Online or Venue)'),
  capacity: z.number().int().positive().optional().nullable(),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
})

export const eventCategorySchema = z.object({
  name: z.string().min(2, 'Category name is required'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().optional(),
})

// ─── Course Schema ───────────────────────────────────────────────────
export const courseSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().optional().nullable(),
  category: z.string().min(1, 'Category is required'),
  instructor: z.string().min(2),
  instructorAvatar: z.string().url().optional().or(z.literal('')).nullable(),
  thumbnail: z.string().url().optional().or(z.literal('')).nullable(),
  rating: z.number().min(0).max(5).default(0),
  reviews: z.number().int().min(0).default(0),
  duration: z.string().min(1),
  durationMonths: z.number().int().min(1).max(36).optional().nullable(),
  deliveryMode: z.enum(['LIVE', 'RECORDED']).optional().default('LIVE'),
  scheduleSummary: z.string().optional().nullable(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'Beginner', 'Intermediate', 'Advanced']),
  price: z.number().nonnegative('Price must be non-negative'),
  originalPrice: z.number().nonnegative('Original price must be non-negative'),
  isPublished: z.boolean().default(false),
  isArchived: z.boolean().optional().default(false),
  partner: z.string().optional().nullable(),
  certificateType: z.string().optional().nullable(),
  skills: z.array(z.string()).optional().default([]),
  syllabus: z.any().optional(),
})

export const courseBatchSchema = z.object({
  name: z.string().min(2, 'Batch name is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  scheduleSummary: z.string().min(2, 'Schedule summary is required'),
  capacity: z.number().int().positive().optional().nullable(),
  status: z.enum(['UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED']).default('UPCOMING'),
  isEnrollmentOpen: z.boolean().default(true),
})

export const classSessionSchema = z.object({
  batchId: z.number().int().positive().optional().nullable(),
  sessionNumber: z.number().int().min(1).default(1),
  moduleTitle: z.string().min(1, 'Module title is required'),
  title: z.string().min(2, 'Session title is required'),
  description: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  durationMinutes: z.number().int().min(5).max(600).default(90),
  status: z.enum(['UPCOMING', 'LIVE_NOW', 'RECORDED', 'CANCELLED']).default('UPCOMING'),
  isFreePreview: z.boolean().default(false),
  recordingUrl: z.string().optional().nullable(),
  recordedAt: z.string().optional().nullable(),
  streamRoomRef: z.string().optional().nullable(),
  notesUrl: z.string().optional().nullable(),
})

export const markSessionRecordedSchema = z.object({
  recordingUrl: z.string().optional().nullable(),
  notesUrl: z.string().optional().nullable(),
})

// ─── Mentor Schema ───────────────────────────────────────────────────
export const mentorSchema = z.object({
  name: z.string().min(2),
  role: z.string().min(2),
  company: z.string().min(1),
  experience: z.string().min(1),
  avatar: z.string().optional().or(z.literal('')),
  linkedin: z.string().url().optional().or(z.literal('')),
  bio: z.string().optional(),
  tags: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
})

// ─── Enquiry Schema (Public Lead Form) ───────────────────────────────
export const enquirySchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(10, 'Valid phone number is required').max(15),
  college: z.string().optional(),
  currentYear: z.string().optional(),
  course: z.string().optional(),
  message: z.string().optional(),
  source: z.string().optional(),
})

export const enquiryUpdateSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'INTERESTED', 'ENROLLED', 'NOT_INTERESTED', 'FOLLOW_UP']).optional(),
  notes: z.string().optional(),
  assignedTo: z.string().optional(),
  followUpDate: z.string().optional().nullable(),
})

// ─── Demo Request Schemas ───────────────────────────────────────────
export const demoRequestSchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(10, 'Valid phone number is required').max(15),
  college: z.string().optional(),
  courseInterest: z.string().optional(),
  preferredDate: z.string().optional(),
  preferredTime: z.string().optional(),
  message: z.string().optional(),
})

export const demoRequestStatusUpdateSchema = z.object({
  status: z.enum(['PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
  notes: z.string().optional(),
  assignedTo: z.string().optional(),
})

// ─── Learning Path Schema ───────────────────────────────────────────
export const learningPathSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().min(10),
  icon: z.string().optional(),
  outcome: z.string().optional(),
  duration: z.string().min(1),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
  courses: z.array(z.object({
    courseId: z.number().int(),
    sortOrder: z.number().int().default(0),
    isMandatory: z.boolean().default(true),
    notes: z.string().optional(),
  })).default([]),
})

// ─── Presigned S3 Upload Request Schema ──────────────────────────────
export const presignedUrlRequestSchema = z.object({
  fileName: z.string().min(1, 'Filename is required'),
  fileType: z.string().regex(/^image\/(jpeg|png|webp|svg\+xml)$/, 'Allowed file types are JPEG, PNG, WebP, SVG'),
  fileSize: z.number().max(5 * 1024 * 1024, 'File size must be 5MB or less'),
  folder: z.enum(['events', 'courses', 'mentors', 'avatars', 'products']).default('events'),
})

// ─── CareerCatch Store Schemas ───────────────────────────────────────
const storeAssetUrl = z
  .string()
  .trim()
  .refine(
    (val) => !val || /^(https?:\/\/|\/)/.test(val),
    'Image URL must be an http(s) URL or relative path starting with /'
  )

export const storeCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(120),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .max(140)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: storeAssetUrl.optional().nullable().or(z.literal('')),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

export const storeProductSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(180),
  slug: z
    .string()
    .trim()
    .min(3, 'Slug is required')
    .max(200)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  shortDescription: z.string().trim().max(280).optional().nullable(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  categoryId: z.number().int().positive('Category is required'),
  sku: z.string().trim().max(64).optional().nullable().or(z.literal('')),
  productType: z.enum(['DIGITAL', 'PHYSICAL']).default('DIGITAL'),
  price: z.number().nonnegative('Price must be 0 or greater'),
  compareAtPrice: z.number().nonnegative('Compare-at price must be 0 or greater').optional().nullable(),
  stockQuantity: z.number().int().min(0, 'Stock cannot be negative').default(0),
  images: z.array(storeAssetUrl).default([]),
  thumbnailUrl: storeAssetUrl.optional().nullable().or(z.literal('')),
  highlights: z.array(z.string().trim().min(1).max(200)).default([]),
  authorOrBrand: z.string().trim().max(120).optional().nullable(),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
})

export const storeCartAddSchema = z.object({
  productId: z.number().int().positive('Valid productId is required'),
  quantity: z.number().int().min(1).max(99).default(1),
})

export const storeCartUpdateSchema = z.object({
  quantity: z.number().int().min(0).max(99),
})

export const storeCheckoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerEmail: z.string().trim().email('Valid email address is required').max(160),
  customerPhone: z.string().trim().min(8, 'Valid phone number is required').max(20),
  shippingAddress: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  demoAcknowledged: z.boolean().refine((v) => v === true, {
    message: 'Please acknowledge that this is a demo order with no real payment',
  }),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .optional(),
})

export const storeOrderStatusUpdateSchema = z.object({
  status: z.enum(['DEMO_PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  paymentStatus: z.enum(['DEMO_SIMULATED', 'UNPAID', 'REFUNDED']).optional(),
})
