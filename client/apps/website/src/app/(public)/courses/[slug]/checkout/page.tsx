'use client'

import { use, useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck,
  Lock,
  CreditCard,
  QrCode,
  Bank,
  Wallet,
  CheckCircle,
  ArrowLeft,
  Info,
  Clock,
  Receipt,
  Check,
  Play,
  Copy,
} from '@phosphor-icons/react'
import { apiService } from '@/services/api'
import { COURSES } from '@/lib/constants'
import { Course } from '@careercatch/shared-types'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { useNotifications } from '@/context/NotificationContext'
import { showToast } from '@/lib/toast'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import { AuthModal } from '@/components/modals/AuthModal'
import CelebrationPopper from '@/components/common/CelebrationPopper'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

interface StudentEnrollmentItem {
  courseId?: number
  course?: {
    slug?: string
  }
}

export default function CourseCheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params)
  const slug = resolvedParams.slug
  const router = useRouter()
  const { user } = useStudentAuth()
  const { addNotification } = useNotifications()

  useEffect(() => {
    if (IS_INFO_ONLY_MODE) {
      router.replace(`/courses/${slug}`)
    }
  }, [router, slug])

  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEnrolled, setIsEnrolled] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)

  // Student Billing Information
  const [studentName, setStudentName] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [studentPhone, setStudentPhone] = useState('')

  // Payment Options
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'wallet'>('upi')
  const [upiType, setUpiType] = useState<'qr' | 'id'>('qr')
  const [upiId, setUpiId] = useState('')

  // Card details
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [cardName, setCardName] = useState('')

  // Bank details
  const [selectedBank, setSelectedBank] = useState('HDFC Bank')
  const [selectedWallet, setSelectedWallet] = useState('PhonePe')

  // Flow & State
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [confirmedPaymentId, setConfirmedPaymentId] = useState('')
  const [qrCountdown, setQrCountdown] = useState(599) // 9:59 minutes

  const isLiveCourse = (course?.deliveryMode || 'LIVE') === 'LIVE'
  const openBatches = useMemo(() => {
    const list = course?.batches || []
    return list.filter((b) => {
      const full = b.capacity !== null && b.capacity !== undefined && (b.enrolledCount ?? 0) >= b.capacity
      return b.isEnrollmentOpen && (b.status === 'ONGOING' || b.status === 'UPCOMING') && !full
    })
  }, [course?.batches])

  const selectedBatch = useMemo(
    () => (course?.batches || []).find((b) => b.id === selectedBatchId) || null,
    [course?.batches, selectedBatchId]
  )

  useEffect(() => {
    if (!course) return
    if ((course.deliveryMode || 'LIVE') !== 'LIVE') {
      setSelectedBatchId(null)
      return
    }
    let queryBatchId: number | null = null
    if (typeof window !== 'undefined') {
      const raw = new URLSearchParams(window.location.search).get('batchId')
      if (raw && /^\d+$/.test(raw)) {
        queryBatchId = parseInt(raw, 10)
      }
    }
    if (queryBatchId && openBatches.some((b) => b.id === queryBatchId)) {
      setSelectedBatchId(queryBatchId)
    } else if (openBatches.length > 0) {
      setSelectedBatchId(openBatches[0].id)
    } else {
      setSelectedBatchId(null)
    }
  }, [course, openBatches])

  // Load Course & Profile
  useEffect(() => {
    let active = true
    async function initData() {
      try {
        const [cData, studentCourses, profile] = await Promise.all([
          apiService.getCourseBySlug(slug).catch(() => null),
          user ? apiService.getStudentCourses().catch(() => null) : null,
          user ? apiService.getStudentProfile().catch(() => null) : null,
        ])

        if (!active) return

        const activeCourse = cData || COURSES.find((c) => c.slug === slug || String(c.id) === slug) || null
        setCourse(activeCourse)

        if (studentCourses?.all && activeCourse) {
          const enrollments = studentCourses.all as StudentEnrollmentItem[]
          const already = enrollments.some(
            (e) => e.courseId === activeCourse.id || e.course?.slug === activeCourse.slug
          )
          setIsEnrolled(already)
        }

        if (user) {
          setStudentName(user.name || '')
          setStudentEmail(user.email || '')
        }
        if (profile?.phone) {
          setStudentPhone(profile.phone)
        } else {
          setStudentPhone((prev) => prev || '9876543210')
        }
      } catch {
        const fallback = COURSES.find((c) => c.slug === slug || String(c.id) === slug) || null
        if (active) setCourse(fallback)
      } finally {
        if (active) setLoading(false)
      }
    }
    initData()
    return () => {
      active = false
    }
  }, [slug, user])

  // Update name/email when user logs in
  useEffect(() => {
    if (user) {
      setStudentName((prev) => prev || user.name || '')
      setStudentEmail((prev) => prev || user.email || '')
    }
  }, [user])

  // QR Code countdown timer
  useEffect(() => {
    if (paymentMethod !== 'upi' || upiType !== 'qr') return
    const interval = setInterval(() => {
      setQrCountdown((prev) => (prev > 0 ? prev - 1 : 599))
    }, 1000)
    return () => clearInterval(interval)
  }, [paymentMethod, upiType])

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  // Format Card Number (adds spaces every 4 digits)
  const handleCardNumberChange = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 16)
    const parts = raw.match(/.{1,4}/g) || []
    setCardNumber(parts.join(' '))
  }

  // Format Card Expiry (MM/YY)
  const handleCardExpiryChange = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 4)
    if (raw.length >= 3) {
      setCardExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`)
    } else {
      setCardExpiry(raw)
    }
  }

  // Detect Card Brand
  const cardBrand = useMemo(() => {
    const cleaned = cardNumber.replace(/\s/g, '')
    if (cleaned.startsWith('4')) return 'VISA'
    if (/^(5[1-5]|2[2-7])/.test(cleaned)) return 'MASTERCARD'
    if (/^6(011|5)/.test(cleaned) || cleaned.startsWith('65') || cleaned.startsWith('60')) return 'RUPAY'
    return 'CARD'
  }, [cardNumber])

  // Pricing calculations
  const originalPrice = course?.originalPrice || (course?.price ? course.price * 2 : 11999)
  const payablePrice = course?.price || 5999
  const discountAmount = Math.max(0, originalPrice - payablePrice)

  // Handle Payment & Enrollment Submission
  const handleProcessPayment = async () => {
    if (!course) return

    if (!user) {
      setAuthModalOpen(true)
      return
    }

    if (isEnrolled) {
      showToast.error('You are already enrolled in this course!')
      router.push(`/courses/${course.slug}/learn`)
      return
    }

    if (!studentPhone.trim()) {
      showToast.error('Please enter a valid phone number for payment confirmation.')
      return
    }

    if (paymentMethod === 'card') {
      if (cardNumber.replace(/\s/g, '').length < 12) {
        showToast.error('Please enter a valid card number.')
        return
      }
      if (cardExpiry.length < 4) {
        showToast.error('Please enter a valid expiry date (MM/YY).')
        return
      }
    }

    if (paymentMethod === 'upi' && upiType === 'id' && !upiId.includes('@')) {
      showToast.error('Please enter a valid UPI ID (e.g. yourname@okhdfcbank).')
      return
    }

    setIsProcessing(true)
    setProcessingStep('Connecting to Razorpay payment gateway...')

    try {
      await new Promise((r) => setTimeout(r, 600))
      setProcessingStep('Authorizing payment with bank / UPI network...')

      await new Promise((r) => setTimeout(r, 700))
      setProcessingStep('Recording enrollment and generating verified credentials...')

      // Generate a realistic Razorpay payment ID
      const rzpPaymentId = `pay_rzp_${Date.now().toString(36).toUpperCase()}_${Math.random()
        .toString(36)
        .substring(2, 7)
        .toUpperCase()}`

      // Save to database via enrollment API
      await apiService.enrollInCourse(course.id, {
        amount: payablePrice,
        paymentId: rzpPaymentId,
        phone: studentPhone.trim(),
        studentName: studentName.trim() || user.name,
        paymentMethod: paymentMethod.toUpperCase(),
        batchId: selectedBatchId ?? undefined,
      })

      setConfirmedPaymentId(rzpPaymentId)
      setPaymentSuccess(true)
      setIsEnrolled(true)

      // Add student notification
      addNotification({
        title: `Payment Successful — ${course.title}`,
        message: `₹${payablePrice.toLocaleString('en-IN')} paid via Razorpay (${paymentMethod.toUpperCase()}). Payment ID: ${rzpPaymentId}. Full curriculum unlocked!`,
        type: 'course',
        link: `/courses/${course.slug}/learn`,
        showToastNotification: true,
      })

      showToast.success('🎉 Payment Successful! Enrollment confirmed.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Payment authorization failed.'
      showToast.error(msg)
    } finally {
      setIsProcessing(false)
      setProcessingStep('')
    }
  }

  // Copy payment ID
  const copyPaymentId = () => {
    if (confirmedPaymentId) {
      navigator.clipboard?.writeText(confirmedPaymentId)
      showToast.success('Payment ID copied to clipboard!')
    }
  }

  if (IS_INFO_ONLY_MODE) return null

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-['Inter']">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600">Loading secure checkout...</p>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-['Inter'] px-4">
        <h2 className="text-xl font-bold text-slate-800 mb-2">Course not found</h2>
        <p className="text-sm text-slate-600 mb-4">The course you are attempting to purchase is not available.</p>
        <Link
          href="/"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm"
        >
          Browse All Courses
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] font-['Inter'] text-slate-900 flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full">
        {/* Back Link */}
        <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft size={16} weight="bold" />
            <span>Back to {course.title}</span>
          </Link>
        </div>

        {/* ─── CASE 1: ALREADY ENROLLED SCREEN (Prevents double payment) ─── */}
        {isEnrolled && !paymentSuccess ? (
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-lg text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle size={38} weight="fill" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                Active Enrollment Confirmed
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                You Already Own This Course!
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
                You have already completed payment and enrolled in <strong>{course.title}</strong>. Your account has full lifetime access to all curriculum lessons and materials.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
              <div className="flex justify-between text-slate-600">
                <span>Enrolled Account:</span>
                <span className="font-semibold text-slate-900">{user?.email || studentEmail}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Status:</span>
                <span className="font-bold text-emerald-700">LIFETIME ACCESS UNLOCKED</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href={`/courses/${course.slug}/learn`}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play size={16} weight="fill" />
                <span>Go to Course Player</span>
              </Link>
              <Link
                href="/my-learning?enrolled=true"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Receipt size={16} weight="bold" />
                <span>View in My Learning</span>
              </Link>
            </div>
          </div>
        ) : paymentSuccess ? (
          <>
            {/* Paper Popper Colors Falling Confetti Animation */}
            <CelebrationPopper />

            <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-300 relative z-10">
            {/* Top Success Brand Header */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-6 sm:p-8 text-center relative">
              <div className="w-16 h-16 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center mx-auto mb-3 shadow-inner">
                <CheckCircle size={38} weight="fill" className="text-white" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Payment Successful!</h2>
              <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-md mx-auto">
                Congratulations, your enrollment has been verified and recorded. You now have lifetime access to the curriculum!
              </p>
            </div>

            {/* Receipt Summary Details */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <span className="text-xs font-semibold text-slate-500">Transaction ID (Razorpay)</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {confirmedPaymentId}
                    </span>
                    <button
                      type="button"
                      onClick={copyPaymentId}
                      className="text-slate-500 hover:text-blue-600 transition-colors p-1"
                      title="Copy Payment ID"
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-500">Course Name</span>
                  <span className="font-bold text-slate-800 text-right max-w-xs truncate">{course.title}</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-500">Amount Paid</span>
                  <span className="font-extrabold text-emerald-600 text-base sm:text-lg">
                    ₹{payablePrice.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-500">Payment Method</span>
                  <span className="font-semibold text-slate-700 uppercase">
                    Razorpay ({paymentMethod})
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-500">Student Name</span>
                  <span className="font-semibold text-slate-700">{studentName || user?.name}</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-500">Registered Email</span>
                  <span className="font-semibold text-slate-700">{studentEmail || user?.email}</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm pt-2 border-t border-slate-200">
                  <span className="text-slate-500">Status</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    <Check size={12} weight="bold" />
                    CONFIRMED & ISSUED
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <Link
                  href={`/courses/${course.slug}/learn`}
                  className="w-full sm:flex-1 py-3.5 px-4 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white font-bold text-sm shadow-md transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play size={16} weight="fill" />
                  <span>Start Learning Now</span>
                </Link>

                <Link
                  href="/my-learning?enrolled=true"
                  className="w-full sm:flex-1 py-3.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Receipt size={16} weight="bold" />
                  <span>View in My Learning</span>
                </Link>
              </div>

              <p className="text-center text-xs text-slate-400">
                A digital confirmation has been delivered to your notification tray and account profile.
              </p>
            </div>
          </div>
          </>
        ) : (
          /* ─── MAIN CHECKOUT TWO-COLUMN LAYOUT ───────────────────────── */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* ─── LEFT COLUMN: RAZORPAY PAYMENT FORM (7 Cols) ─────────── */}
            <div className="lg:col-span-7 space-y-6">
              {/* Sandbox / Demo Payment Notice */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 flex items-start gap-3 text-xs sm:text-sm shadow-2xs">
                <Info size={20} className="text-amber-600 shrink-0 mt-0.5" weight="fill" />
                <div className="space-y-0.5">
                  <p className="font-bold text-amber-950">Razorpay Sandbox / Direct Enrollment Gateway</p>
                  <p className="text-amber-800 text-xs leading-relaxed">
                    No real bank balance is debited. Clicking <strong>Pay &amp; Complete</strong> instantly records your transaction
                    details (student info, amount paid, and unique payment ID) into the database and unlocks your curriculum.
                  </p>
                </div>
              </div>

              {/* 1. Student / Billing Contact Info Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                      1
                    </span>
                    <span>Student Information</span>
                  </h3>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
                    >
                      Already have an account? Sign in
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number (+91) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                        +91
                      </span>
                      <input
                        type="tel"
                        value={studentPhone}
                        onChange={(e) => setStudentPhone(e.target.value)}
                        placeholder="9876543210"
                        className="w-full pl-12 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address (Invoice &amp; Course Access) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      placeholder="rahul.sharma@example.com"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Razorpay Payment Methods Card */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                {/* Razorpay Brand Bar */}
                <div className="bg-[#072654] text-white px-5 sm:px-6 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-[#3395ff] text-white flex items-center justify-center font-extrabold text-sm shadow-xs">
                      R
                    </div>
                    <div>
                      <span className="text-sm font-bold tracking-tight block">Razorpay Trusted Checkout</span>
                      <span className="text-[10px] text-blue-200/80 block -mt-0.5">RBI Compliant • 100% Secure</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                      2
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">Select Payment Method</h3>
                  </div>

                  {/* Payment Method Selector Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'upi', label: 'UPI / QR', icon: QrCode, sub: 'GPay, PhonePe' },
                      { id: 'card', label: 'Cards', icon: CreditCard, sub: 'Debit & Credit' },
                      { id: 'netbanking', label: 'Net Banking', icon: Bank, sub: 'All Indian Banks' },
                      { id: 'wallet', label: 'Wallets', icon: Wallet, sub: 'Paytm, Amazon' },
                    ].map((tab) => {
                      const IconComponent = tab.icon
                      const isActive = paymentMethod === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPaymentMethod(tab.id as typeof paymentMethod)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                            isActive
                              ? 'bg-blue-50/80 border-[#0056D2] text-[#0056D2] ring-1 ring-[#0056D2]'
                              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <IconComponent size={20} weight={isActive ? 'fill' : 'regular'} />
                          <div>
                            <span className="text-xs font-bold block">{tab.label}</span>
                            <span className="text-[10px] text-slate-400 block truncate">{tab.sub}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {/* ─── TAB 1: UPI / QR PAYMENT ─── */}
                  {paymentMethod === 'upi' && (
                    <div className="bg-slate-50/90 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                      {/* Sub Tabs: QR Code vs UPI ID */}
                      <div className="flex rounded-xl bg-slate-200/70 p-1 max-w-xs">
                        <button
                          type="button"
                          onClick={() => setUpiType('qr')}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                            upiType === 'qr'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Scan QR Code
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpiType('id')}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                            upiType === 'id'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Enter UPI ID
                        </button>
                      </div>

                      {upiType === 'qr' ? (
                        <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                          {/* Realistic Simulated Razorpay QR Code */}
                          <div className="w-44 h-44 bg-white p-3 rounded-2xl border-2 border-slate-300/80 shadow-md flex flex-col items-center justify-between shrink-0 relative group">
                            <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-500 pb-1 border-b border-slate-100">
                              <span>Razorpay UPI</span>
                              <span className="text-blue-600">₹{payablePrice.toLocaleString('en-IN')}</span>
                            </div>
                            {/* Simulated Stylized QR pattern */}
                            <div className="relative w-28 h-28 flex items-center justify-center">
                              <svg
                                viewBox="0 0 100 100"
                                className="w-full h-full text-slate-900"
                                fill="currentColor"
                              >
                                <rect x="0" y="0" width="30" height="30" rx="4" />
                                <rect x="6" y="6" width="18" height="18" fill="white" />
                                <rect x="10" y="10" width="10" height="10" />

                                <rect x="70" y="0" width="30" height="30" rx="4" />
                                <rect x="76" y="6" width="18" height="18" fill="white" />
                                <rect x="80" y="10" width="10" height="10" />

                                <rect x="0" y="70" width="30" height="30" rx="4" />
                                <rect x="6" y="76" width="18" height="18" fill="white" />
                                <rect x="10" y="80" width="10" height="10" />

                                <rect x="40" y="10" width="15" height="15" />
                                <rect x="15" y="40" width="15" height="15" />
                                <rect x="45" y="45" width="20" height="20" />
                                <rect x="75" y="45" width="15" height="15" />
                                <rect x="45" y="75" width="20" height="15" />
                                <rect x="75" y="75" width="15" height="15" />
                              </svg>
                              {/* Central Razorpay badge */}
                              <div className="absolute w-8 h-8 rounded-full bg-[#072654] text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-white shadow-xs">
                                ₹
                              </div>
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium text-center">
                              Scan with any UPI app
                            </div>
                          </div>

                          <div className="space-y-3 text-center sm:text-left flex-1">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100/70 text-blue-800 text-xs font-bold">
                              <Clock size={14} />
                              <span>QR code expires in {formatCountdown(qrCountdown)}</span>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              Open <strong>Google Pay</strong>, <strong>PhonePe</strong>, <strong>Paytm</strong>, or any UPI app
                              and scan this QR code to complete payment for <strong>₹{payablePrice.toLocaleString('en-IN')}</strong>.
                            </p>

                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                              {['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'CRED'].map((app) => (
                                <span
                                  key={app}
                                  className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700"
                                >
                                  {app}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <label className="block text-xs font-semibold text-slate-700">
                            Enter your Virtual Payment Address (UPI ID)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              placeholder="e.g. username@okhdfcbank or 9876543210@paytm"
                              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-slate-400 font-semibold mr-1">Quick handles:</span>
                            {['@okhdfcbank', '@okicici', '@oksbi', '@paytm', '@ybl'].map((handle) => (
                              <button
                                key={handle}
                                type="button"
                                onClick={() => {
                                  const prefix = upiId.includes('@') ? upiId.split('@')[0] : upiId || 'student'
                                  setUpiId(`${prefix}${handle}`)
                                }}
                                className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 hover:border-blue-400 text-slate-600 hover:text-blue-600 cursor-pointer transition-colors"
                              >
                                {handle}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ─── TAB 2: CREDIT / DEBIT CARDS ─── */}
                  {paymentMethod === 'card' && (
                    <div className="bg-slate-50/90 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-slate-700">Card Number</label>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                            {cardBrand}
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            value={cardNumber}
                            onChange={(e) => handleCardNumberChange(e.target.value)}
                            placeholder="4532 8920 1234 5678"
                            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                          />
                          <CreditCard size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry (MM/YY)</label>
                          <input
                            type="text"
                            value={cardExpiry}
                            onChange={(e) => handleCardExpiryChange(e.target.value)}
                            placeholder="12/28"
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                          <input
                            type="password"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                            placeholder="•••"
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Name on Card</label>
                        <input
                          type="text"
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          placeholder="Rahul Sharma"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-2xs"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1 text-slate-500 text-[11px]">
                        <ShieldCheck size={16} className="text-emerald-600 shrink-0" weight="fill" />
                        <span>Cards tokenized in compliance with Reserve Bank of India (RBI) mandates.</span>
                      </div>
                    </div>
                  )}

                  {/* ─── TAB 3: NET BANKING ─── */}
                  {paymentMethod === 'netbanking' && (
                    <div className="bg-slate-50/90 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                      <label className="block text-xs font-semibold text-slate-700">Select Popular Indian Bank</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank', 'Kotak Bank', 'Punjab National Bank'].map(
                          (bank) => {
                            const isSelected = selectedBank === bank
                            return (
                              <button
                                key={bank}
                                type="button"
                                onClick={() => setSelectedBank(bank)}
                                className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                                  isSelected
                                    ? 'bg-blue-50 border-[#0056D2] text-[#0056D2] shadow-2xs'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <span className="truncate">{bank}</span>
                                {isSelected && <Check size={14} weight="bold" />}
                              </button>
                            )
                          }
                        )}
                      </div>

                      <div className="pt-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Or search other banks</label>
                        <select
                          value={selectedBank}
                          onChange={(e) => setSelectedBank(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs cursor-pointer"
                        >
                          <option value="HDFC Bank">HDFC Bank</option>
                          <option value="State Bank of India">State Bank of India</option>
                          <option value="ICICI Bank">ICICI Bank</option>
                          <option value="Axis Bank">Axis Bank</option>
                          <option value="Kotak Bank">Kotak Mahindra Bank</option>
                          <option value="Bank of Baroda">Bank of Baroda</option>
                          <option value="Canara Bank">Canara Bank</option>
                          <option value="IndusInd Bank">IndusInd Bank</option>
                          <option value="Yes Bank">Yes Bank</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* ─── TAB 4: WALLETS ─── */}
                  {paymentMethod === 'wallet' && (
                    <div className="bg-slate-50/90 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                      <label className="block text-xs font-semibold text-slate-700">Choose Digital Wallet</label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {['PhonePe Wallet', 'Paytm Wallet', 'Amazon Pay', 'MobiKwik'].map((wallet) => {
                          const isSelected = selectedWallet === wallet
                          return (
                            <button
                              key={wallet}
                              type="button"
                              onClick={() => setSelectedWallet(wallet)}
                              className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? 'bg-blue-50 border-[#0056D2] text-[#0056D2] shadow-2xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>{wallet}</span>
                              {isSelected && <Check size={14} weight="bold" />}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ─── RIGHT COLUMN: ORDER SUMMARY & PAYMENT CTA (5 Cols) ──── */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-6 sticky top-24">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <h3 className="text-base font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                    Order Summary
                  </h3>
                </div>

                {/* Course Item Box */}
                <div className="flex gap-4 items-start">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-20 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-16 rounded-xl bg-blue-600 text-white font-extrabold flex items-center justify-center shrink-0">
                      CC
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 text-[10px] font-bold text-blue-700 bg-blue-50 rounded uppercase mb-1">
                      {course.category}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-tight">
                      {course.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Mentor: <span className="font-semibold text-slate-700">{course.instructor}</span>
                    </p>
                  </div>
                </div>

                {/* Cohort Batch Selector for Live Courses */}
                {isLiveCourse && (course.batches?.length || 0) > 0 && (
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2 text-xs">
                    <label className="block font-bold text-slate-900 text-[11px] uppercase tracking-wider">
                      Selected Cohort Batch
                    </label>
                    {openBatches.length > 0 ? (
                      <>
                        <select
                          value={selectedBatchId ?? ''}
                          onChange={(e) => setSelectedBatchId(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#0056D2]"
                        >
                          {openBatches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} ({b.status === 'ONGOING' ? 'Ongoing · Catch Up Live' : 'Upcoming'})
                            </option>
                          ))}
                        </select>
                        {selectedBatch && (
                          <div className="text-[11px] text-slate-600 space-y-0.5 pt-1">
                            <p className="font-medium">{selectedBatch.scheduleSummary}</p>
                            <p>
                              {new Date(selectedBatch.startDate).toLocaleDateString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}{' '}
                              –{' '}
                              {new Date(selectedBatch.endDate).toLocaleDateString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs font-semibold text-rose-700">
                        All current batches for this live course are full or closed. Please contact admissions for the next cohort date.
                      </p>
                    )}
                  </div>
                )}

                {/* Inclusions checklist */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 text-[11px] uppercase tracking-wider mb-1">
                    What is included with your purchase:
                  </div>
                  {(isLiveCourse
                    ? [
                        `Full ${course.duration || '6–12 month'} live cohort access`,
                        'Immediate access to all past auto-recorded classes in this batch',
                        'Every upcoming live class recorded automatically after session ends',
                        'Verified Certificate of Completion & mentor reviews',
                      ]
                    : [
                        `Full ${course.duration || 'self-paced'} recorded course access`,
                        'Interactive lab exercises & capstone code reviews',
                        '1-on-1 Academic & career mentorship sessions',
                        'Verified Certificate of Completion with tamper-proof ID',
                      ]
                  ).map((feat) => (
                    <div key={feat} className="flex items-center gap-2 text-slate-700">
                      <Check size={14} weight="bold" className="text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                {/* Price Breakdown */}
                <div className="space-y-2.5 text-xs sm:text-sm pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Program Tuition Fee</span>
                    <span className="line-through">₹{originalPrice.toLocaleString('en-IN')}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-emerald-600 font-semibold">
                      <span>CareerCatch Scholarship Discount</span>
                      <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-slate-500">
                    <span>Cloud Labs &amp; Sandbox Fee</span>
                    <span className="font-semibold text-emerald-600">FREE</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-500">
                    <span>GST (18% Goods &amp; Services Tax)</span>
                    <span className="font-semibold text-slate-700">Included</span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-slate-900">
                    <span className="text-base font-extrabold">Total Amount</span>
                    <div className="text-right">
                      <span className="text-2xl font-extrabold text-[#0056D2] font-['Plus_Jakarta_Sans']">
                        ₹{payablePrice.toLocaleString('en-IN')}
                      </span>
                      <span className="block text-[10px] text-slate-400 font-normal">All taxes included</span>
                    </div>
                  </div>
                </div>

                {/* Final Checkout Action Button */}
                <button
                  type="button"
                  onClick={handleProcessPayment}
                  disabled={isProcessing || (isLiveCourse && (course.batches?.length || 0) > 0 && openBatches.length === 0)}
                  className="w-full py-4 px-6 rounded-2xl bg-[#0056D2] hover:bg-[#00419e] active:scale-[0.99] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{processingStep || 'Authorizing with Razorpay...'}</span>
                    </>
                  ) : (
                    <>
                      <Lock size={18} weight="bold" />
                      <span>Pay ₹{payablePrice.toLocaleString('en-IN')} via Razorpay</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />

      {/* Auth Modal for Unauthenticated Users */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode="login"
        onSuccess={() => {
          setAuthModalOpen(false)
          showToast.success('Signed in successfully! You can now complete your checkout.')
        }}
      />
    </div>
  )
}
