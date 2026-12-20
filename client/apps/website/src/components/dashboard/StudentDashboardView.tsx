'use client'

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import {
  BookOpen,
  CalendarBlank,
  Certificate,
  CheckCircle,
  Clock,
  Sparkle,
  ArrowRight,
  DownloadSimple,
  ShareNetwork,
  X,
  ShieldCheck,
  VideoCamera,
  MagnifyingGlass,
  Funnel,
  ArrowsDownUp,
  CaretDown,
  GraduationCap,
} from '@phosphor-icons/react'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { showToast } from '@/lib/toast'
import { apiService, resolveWebsiteAssetUrl, UpcomingClassItem } from '@/services/api'
import {
  getCourseProgressPercent,
  getCourseResumeState,
  formatResumeTime,
} from '@/lib/learningProgress'

interface CourseEnrollment {
  id: number
  courseId: number
  batchId?: number | null
  studentName: string
  email: string
  phone: string
  status: string
  amount?: number
  paymentId?: string
  createdAt: string
  updatedAt: string
  recordedCount?: number
  upcomingCount?: number
  nextSession?: {
    id: number
    title: string
    scheduledAt?: string | null
  } | null
  batch?: {
    id: number
    name: string
    startDate: string
    endDate: string
    scheduleSummary: string
    status: string
  } | null
  course: {
    id: number
    title: string
    slug: string
    category: string
    duration: string
    deliveryMode?: 'LIVE' | 'RECORDED'
    level: string
    instructor: string
    thumbnail?: string
    price: number
  }
}

interface StudentCertificate {
  id: string
  courseTitle: string
  courseSlug: string
  studentName: string
  completedDate: string | Date
  grade: string
  duration: string
  skills: string[]
}

interface DemoBooking {
  id: number
  fullName: string
  email: string
  phone: string
  courseInterest?: string
  preferredDate?: string
  preferredTime?: string
  status: string
  createdAt: string
}

export function StudentDashboardView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const enrolledParam = searchParams.get('enrolled')
  const { user } = useStudentAuth()

  // State
  const [activeTab, setActiveTab] = useState<'all' | 'ongoing' | 'completed' | 'certificates' | 'demos'>('all')
  const [coursesData, setCoursesData] = useState<{
    all: CourseEnrollment[]
    ongoing: CourseEnrollment[]
    completed: CourseEnrollment[]
    certificates: StudentCertificate[]
    demoBookings: DemoBooking[]
  }>({
    all: [],
    ongoing: [],
    completed: [],
    certificates: [],
    demoBookings: [],
  })
  const [loadingData, setLoadingData] = useState(true)
  const [upcomingClasses, setUpcomingClasses] = useState<UpcomingClassItem[]>([])
  const [selectedCertificate, setSelectedCertificate] = useState<StudentCertificate | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null)

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState<'All' | 'ongoing' | 'completed'>('All')
  const [selectedLevel, setSelectedLevel] = useState('All')
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'title-asc' | 'title-desc' | 'progress-high' | 'progress-low'
  >('newest')

  // Load student dashboard data
  useEffect(() => {
    let isMounted = true
    async function loadData() {
      try {
        const [cData, pData, uClasses] = await Promise.all([
          apiService.getStudentCourses().catch(() => ({
            all: [],
            ongoing: [],
            completed: [],
            certificates: [],
            demoBookings: [],
          })),
          apiService.getStudentProfile().catch(() => null),
          apiService.getUpcomingClasses().catch(() => []),
        ])

        if (isMounted) {
          setCoursesData(cData as unknown as typeof coursesData)
          setUpcomingClasses(uClasses)
          if (pData?.user?.avatar) {
            setProfileAvatar(pData.user.avatar)
          }
        }
      } catch (err) {
        console.error('Failed to load student dashboard:', err)
      } finally {
        if (isMounted) setLoadingData(false)
      }
    }
    loadData()
    return () => {
      isMounted = false
    }
  }, [user])

  const currentAvatar = profileAvatar || user?.avatar || null

  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam && ['all', 'ongoing', 'completed', 'certificates', 'demos'].includes(tabParam)) {
      setActiveTab(tabParam as typeof activeTab)
    }
  }, [searchParams])

  // Dynamic available categories from enrolled courses only
  const availableCategories = useMemo(() => {
    const cats = new Set<string>()
    coursesData.all.forEach((enrollment) => {
      const cat = enrollment.course?.category?.trim()
      if (cat) {
        cats.add(cat)
      }
    })
    return Array.from(cats).sort()
  }, [coursesData.all])

  // Dynamic available levels from enrolled courses only
  const availableLevels = useMemo(() => {
    const levels = new Set<string>()
    coursesData.all.forEach((enrollment) => {
      const lvl = enrollment.course?.level?.trim()
      if (lvl) {
        const formatted = lvl.charAt(0).toUpperCase() + lvl.slice(1).toLowerCase()
        levels.add(formatted)
      }
    })
    return Array.from(levels).sort()
  }, [coursesData.all])

  // Determine active base course collection based on tab
  const baseCourses = useMemo(() => {
    if (activeTab === 'ongoing') return coursesData.ongoing
    if (activeTab === 'completed') return coursesData.completed
    if (activeTab === 'all') return coursesData.all
    return []
  }, [activeTab, coursesData])

  // Filter and sort courses
  const filteredCourses = useMemo(() => {
    if (activeTab === 'certificates' || activeTab === 'demos') return []

    return baseCourses
      .filter((enrollment) => {
        const course = enrollment.course
        if (!course) return false

        // Status filter (active on 'all' tab)
        if (activeTab === 'all' && selectedStatus !== 'All') {
          const isCompleted = enrollment.status === 'COMPLETED'
          if (selectedStatus === 'completed' && !isCompleted) return false
          if (selectedStatus === 'ongoing' && isCompleted) return false
        }

        // Category filter
        if (selectedCategory !== 'All') {
          const catLower = selectedCategory.toLowerCase()
          const courseCatLower = (course.category || '').toLowerCase()
          if (!courseCatLower.includes(catLower) && !catLower.includes(courseCatLower)) {
            return false
          }
        }

        // Level filter
        if (selectedLevel !== 'All') {
          if ((course.level || '').toLowerCase() !== selectedLevel.toLowerCase()) {
            return false
          }
        }

        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim()
          const titleMatch = (course.title || '').toLowerCase().includes(q)
          const catMatch = (course.category || '').toLowerCase().includes(q)
          const instructorMatch = (course.instructor || '').toLowerCase().includes(q)
          if (!titleMatch && !catMatch && !instructorMatch) return false
        }

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'title-asc') {
          return (a.course.title || '').localeCompare(b.course.title || '')
        }
        if (sortBy === 'title-desc') {
          return (b.course.title || '').localeCompare(a.course.title || '')
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        }
        if (sortBy === 'progress-high') {
          const aProg = hydrated ? getCourseProgressPercent(a.course.id, a.status === 'COMPLETED') : a.status === 'COMPLETED' ? 100 : 0
          const bProg = hydrated ? getCourseProgressPercent(b.course.id, b.status === 'COMPLETED') : b.status === 'COMPLETED' ? 100 : 0
          return bProg - aProg
        }
        if (sortBy === 'progress-low') {
          const aProg = hydrated ? getCourseProgressPercent(a.course.id, a.status === 'COMPLETED') : a.status === 'COMPLETED' ? 100 : 0
          const bProg = hydrated ? getCourseProgressPercent(b.course.id, b.status === 'COMPLETED') : b.status === 'COMPLETED' ? 100 : 0
          return aProg - bProg
        }
        // Default: newest
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
  }, [baseCourses, activeTab, selectedStatus, selectedCategory, selectedLevel, searchQuery, sortBy, hydrated])

  // Filter and sort certificates
  const filteredCertificates = useMemo(() => {
    if (activeTab !== 'certificates') return []

    return coursesData.certificates
      .filter((cert) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim()
          const titleMatch = (cert.courseTitle || '').toLowerCase().includes(q)
          const idMatch = (cert.id || '').toLowerCase().includes(q)
          const skillsMatch = (cert.skills || []).some((s) => s.toLowerCase().includes(q))
          if (!titleMatch && !idMatch && !skillsMatch) return false
        }
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'title-asc') {
          return (a.courseTitle || '').localeCompare(b.courseTitle || '')
        }
        if (sortBy === 'title-desc') {
          return (b.courseTitle || '').localeCompare(a.courseTitle || '')
        }
        if (sortBy === 'oldest') {
          return new Date(a.completedDate).getTime() - new Date(b.completedDate).getTime()
        }
        return new Date(b.completedDate).getTime() - new Date(a.completedDate).getTime()
      })
  }, [coursesData.certificates, activeTab, searchQuery, sortBy])

  // Has any active filter
  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    (selectedCategory !== 'All' && activeTab !== 'certificates' && activeTab !== 'demos') ||
    (selectedStatus !== 'All' && activeTab === 'all') ||
    (selectedLevel !== 'All' && activeTab !== 'certificates' && activeTab !== 'demos') ||
    sortBy !== 'newest'
  )

  const clearAllFilters = () => {
    setSearchQuery('')
    setSelectedCategory('All')
    setSelectedStatus('All')
    setSelectedLevel('All')
    setSortBy('newest')
  }

  return (
    <div className="bg-white font-['Inter'] min-h-screen">
      {/* ─── My Learning Full-Viewport Workspace Section (Covers Browser Screen Full across all browsers) ─── */}
      <section className="w-full min-h-student-workspace flex flex-col justify-between bg-white">
        {/* ─── My Learning Full-Width Black Header (Attached Directly to Navbar) ─── */}
        <div className="w-full bg-[#1c1d1f] text-white shrink-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
            {/* Enrollment Confirmation Alert if redirected */}
            {enrolledParam && (
              <div className="mb-6 p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs sm:text-sm font-semibold flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle size={22} weight="fill" className="text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-bold text-white">🎉 Enrollment Confirmed</p>
                    <p className="text-xs text-emerald-200/90 mt-0.5 font-normal">
                      Welcome to the program! Your course materials and learning modules have been unlocked below.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => router.replace('/')}
                  className="text-xs text-emerald-300 hover:text-white underline font-medium cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Top Row: Student Welcome & Quick Stats */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/10 border border-white/15 text-white font-extrabold text-xl sm:text-2xl flex items-center justify-center font-['Plus_Jakarta_Sans'] shadow-inner shrink-0 overflow-hidden">
                  {currentAvatar ? (
                    <img
                      src={resolveWebsiteAssetUrl(currentAvatar)}
                      alt={user?.name || 'Student Avatar'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user?.name?.charAt(0).toUpperCase() || 'S'
                  )}
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold font-['Plus_Jakarta_Sans'] text-white flex items-center gap-2">
                    <span>Welcome back, {user?.name || 'Student'}!</span>
                    <motion.span
                      className="inline-block origin-[70%_70%] cursor-default select-none"
                      initial={{ rotate: 0 }}
                      animate={{ rotate: [0, 14, -8, 14, -4, 10, 0] }}
                      transition={{
                        duration: 1.4,
                        delay: 0.25,
                        ease: 'easeInOut',
                      }}
                    >
                      👋
                    </motion.span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Track your course progress, resume interactive labs, and claim verified credentials.
                  </p>
                </div>
              </div>

              {/* Quick Metrics Counter Grid (Interactive Tabs Shortcut) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('all')
                    clearAllFilters()
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${activeTab === 'all'
                    ? 'bg-white/15 border-white/40 ring-1 ring-white/30'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  title="View all enrolled programs"
                >
                  <span className="text-[11px] text-slate-300 block">All Enrolled</span>
                  <span className="text-base sm:text-lg font-bold text-white">{coursesData.all.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('ongoing')
                    clearAllFilters()
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${activeTab === 'ongoing'
                    ? 'bg-amber-500/20 border-amber-400/40 ring-1 ring-amber-400/30'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  title="View ongoing in-progress courses"
                >
                  <span className="text-[11px] text-amber-200 block">In Progress</span>
                  <span className="text-base sm:text-lg font-bold text-amber-400">{coursesData.ongoing.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('completed')
                    clearAllFilters()
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${activeTab === 'completed'
                    ? 'bg-emerald-500/20 border-emerald-400/40 ring-1 ring-emerald-400/30'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  title="View completed courses"
                >
                  <span className="text-[11px] text-emerald-200 block">Completed</span>
                  <span className="text-base sm:text-lg font-bold text-emerald-400">{coursesData.completed.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('certificates')
                    clearAllFilters()
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${activeTab === 'certificates'
                    ? 'bg-purple-500/20 border-purple-400/40 ring-1 ring-purple-400/30'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  title="View issued certificates"
                >
                  <span className="text-[11px] text-purple-200 block">Certificates</span>
                  <span className="text-base sm:text-lg font-bold text-purple-400">{coursesData.certificates.length}</span>
                </button>
              </div>
            </div>

            {/* Bottom Row: Large "My learning" Title + Pure Text Tabs */}
            <div className="pt-6">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-['Plus_Jakarta_Sans'] tracking-tight mb-5">
                My learning
              </h1>

              {/* Navigation Tabs directly touching bottom of the black header */}
              <div className="flex border-b border-white/20 gap-6 sm:gap-8 overflow-x-auto scrollbar-none">
                {[
                  { key: 'all', label: 'All courses', count: coursesData.all.length },
                  { key: 'ongoing', label: 'In progress', count: coursesData.ongoing.length },
                  { key: 'completed', label: 'Completed courses', count: coursesData.completed.length },
                  { key: 'certificates', label: 'Certifications', count: coursesData.certificates.length },
                ].map((tab) => {
                  const isActive = activeTab === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key as typeof activeTab)}
                      className={`pb-3 text-sm font-semibold transition-all cursor-pointer shrink-0 border-b-2 flex items-center gap-2 ${isActive
                        ? 'text-white border-white font-bold'
                        : 'text-slate-400 hover:text-white border-transparent font-medium'
                        }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs ${isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ─── Student Courses & Content Section ─── */}
        <div className="w-full flex-1 bg-white flex flex-col justify-start">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full flex-1 flex flex-col space-y-6">
            {/* ─── FILTER & SEARCH TOOLBAR AREA (Coursera / Udemy Enterprise Style) ─── */}
            <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-2xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                {/* Left: Search Input */}
                <div className="relative flex-1 max-w-lg">
                  <MagnifyingGlass size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeTab === 'certificates'
                        ? 'Search certificates by course title, credential ID, or skill...'
                        : 'Search my courses by title, mentor, or category...'
                    }
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-1 focus:ring-[#0056D2] shadow-2xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X size={14} weight="bold" />
                    </button>
                  )}
                </div>

                {/* Right: Filters & Sort Dropdowns */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Category Dropdown (Courses only) */}
                  {activeTab !== 'certificates' && activeTab !== 'demos' && (
                    <div className="relative">
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="appearance-none pl-8 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:border-slate-400 focus:outline-none focus:border-[#0056D2] cursor-pointer shadow-2xs"
                      >
                        <option value="All">All Categories</option>
                        {availableCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <Funnel
                        size={14}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <CaretDown
                        size={12}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                    </div>
                  )}

                  {/* Status Dropdown (Active when on 'All courses' tab) */}
                  {activeTab === 'all' && (
                    <div className="relative">
                      <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value as typeof selectedStatus)}
                        className="appearance-none pl-3 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:border-slate-400 focus:outline-none focus:border-[#0056D2] cursor-pointer shadow-2xs"
                      >
                        <option value="All">All Statuses</option>
                        <option value="ongoing">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <CaretDown
                        size={12}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                    </div>
                  )}

                  {/* Skill Level Dropdown (Courses only) */}
                  {activeTab !== 'certificates' && activeTab !== 'demos' && (
                    <div className="relative">
                      <select
                        value={selectedLevel}
                        onChange={(e) => setSelectedLevel(e.target.value)}
                        className="appearance-none pl-8 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:border-slate-400 focus:outline-none focus:border-[#0056D2] cursor-pointer shadow-2xs"
                      >
                        <option value="All">All Levels</option>
                        {availableLevels.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                      <GraduationCap
                        size={14}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <CaretDown
                        size={12}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                    </div>
                  )}

                  {/* Sort By Dropdown */}
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="appearance-none pl-8 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:border-slate-400 focus:outline-none focus:border-[#0056D2] cursor-pointer shadow-2xs"
                    >
                      <option value="newest">Recently Enrolled</option>
                      <option value="oldest">Oldest Enrolled</option>
                      <option value="title-asc">Title: A to Z</option>
                      <option value="title-desc">Title: Z to A</option>
                      {activeTab !== 'certificates' && activeTab !== 'demos' && (
                        <>
                          <option value="progress-high">Progress: High to Low</option>
                          <option value="progress-low">Progress: Low to High</option>
                        </>
                      )}
                    </select>
                    <ArrowsDownUp
                      size={14}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <CaretDown
                      size={12}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                  </div>

                  {/* Reset Filters CTA */}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <X size={13} weight="bold" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Category Pills (Courses only - shown only when categories exist) */}
              {activeTab !== 'certificates' && activeTab !== 'demos' && availableCategories.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                    Quick Filters:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${selectedCategory === 'All'
                      ? 'bg-[#0056D2] text-white border-[#0056D2] shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                  >
                    All Categories
                  </button>
                  {availableCategories.map((cat) => {
                    const isSelected = selectedCategory === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(isSelected ? 'All' : cat)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${isSelected
                          ? 'bg-[#0056D2] text-white border-[#0056D2] shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                      >
                        {cat}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Active Filters Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-200/70 text-xs text-slate-500">
                <div>
                  Showing{' '}
                  <span className="font-bold text-slate-900">
                    {activeTab === 'certificates' ? filteredCertificates.length : filteredCourses.length}
                  </span>{' '}
                  of{' '}
                  <span className="font-bold text-slate-900">
                    {activeTab === 'certificates' ? coursesData.certificates.length : baseCourses.length}
                  </span>{' '}
                  {activeTab === 'certificates' ? 'certifications' : 'programs'}
                </div>

                {hasActiveFilters && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {searchQuery && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px] border border-blue-200">
                        Search: &quot;{searchQuery}&quot;
                        <button onClick={() => setSearchQuery('')} className="hover:text-blue-900 cursor-pointer">
                          <X size={11} weight="bold" />
                        </button>
                      </span>
                    )}
                    {selectedCategory !== 'All' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px] border border-blue-200">
                        Category: {selectedCategory}
                        <button onClick={() => setSelectedCategory('All')} className="hover:text-blue-900 cursor-pointer">
                          <X size={11} weight="bold" />
                        </button>
                      </span>
                    )}
                    {selectedStatus !== 'All' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px] border border-slate-200">
                        Status: {selectedStatus === 'ongoing' ? 'In Progress' : 'Completed'}
                        <button onClick={() => setSelectedStatus('All')} className="hover:text-slate-900 cursor-pointer">
                          <X size={11} weight="bold" />
                        </button>
                      </span>
                    )}
                    {selectedLevel !== 'All' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px] border border-slate-200">
                        Level: {selectedLevel}
                        <button onClick={() => setSelectedLevel('All')} className="hover:text-slate-900 cursor-pointer">
                          <X size={11} weight="bold" />
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs text-[#0056D2] hover:underline font-bold ml-1 cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* ─── UPCOMING LIVE CLASSES STRIP ───────────────────────────────────────── */}
            {upcomingClasses.length > 0 && activeTab !== 'certificates' && activeTab !== 'demos' && (
              <div className="mb-6 p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-white to-indigo-50/60 border border-blue-200/80 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                        Upcoming Live Classes
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Live streaming room integration is pending — past live sessions appear automatically as Recorded Replays inside each course.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {upcomingClasses.slice(0, 3).map((cls) => (
                    <Link
                      key={cls.id}
                      href={`/courses/${cls.course.slug}/learn?session=${cls.id}`}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                          <span className="text-[#0056D2] truncate">{cls.course.title}</span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                            {cls.status === 'LIVE_NOW' ? 'Live Slot' : 'Scheduled'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 mt-1 line-clamp-2">{cls.title}</p>
                        {cls.batch?.name && (
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">{cls.batch.name}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                        <span className="flex items-center gap-1 font-medium">
                          <CalendarBlank size={13} className="text-blue-600" />
                          {cls.scheduledAt
                            ? new Date(cls.scheduledAt).toLocaleString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                              })
                            : 'Schedule TBA'}
                        </span>
                        <span className="font-bold text-[#0056D2]">Open Room →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* ─── TAB 1 & 2 & ALL: COURSES CONTENT ─────────────────────────────────── */}
            {(activeTab === 'all' || activeTab === 'ongoing' || activeTab === 'completed') && (
              <div className="w-full flex-1 flex flex-col justify-start">
                {loadingData ? (
                  <div className="py-16 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    <span>Loading your enrolled courses...</span>
                  </div>
                ) : baseCourses.length === 0 ? (
                  /* Zero Courses in this tab */
                  <div className="p-8 sm:p-14 rounded-3xl bg-white border border-dashed border-slate-300 text-center space-y-4 my-8 max-w-2xl mx-auto w-full">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                      <BookOpen size={28} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900">
                        {activeTab === 'completed'
                          ? 'No completed courses yet'
                          : activeTab === 'ongoing'
                            ? 'No active ongoing courses'
                            : 'No enrolled courses found'}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                        {activeTab === 'completed'
                          ? 'Finish your modules and practical capstone deliverables to receive verified certificates.'
                          : 'Explore our industry-standard career tracks and start your upskilling journey today.'}
                      </p>
                    </div>
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
                    >
                      <span>Explore Programs</span>
                      <ArrowRight size={16} weight="bold" />
                    </Link>
                  </div>
                ) : filteredCourses.length === 0 ? (
                  /* Filter criteria returned 0 results */
                  <div className="p-8 sm:p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3 my-8 max-w-lg mx-auto w-full shadow-2xs">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0056D2] flex items-center justify-center mx-auto">
                      <Funnel size={24} />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">No courses match your filters</h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                      We couldn&apos;t find any enrolled courses matching your current search query or filter selection.
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      <X size={14} weight="bold" />
                      <span>Reset All Filters</span>
                    </button>
                  </div>
                ) : (
                  /* Course Grid */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCourses.map((enrollment) => {
                      const isCompleted = enrollment.status === 'COMPLETED'
                      const progressPct = hydrated
                        ? getCourseProgressPercent(enrollment.course.id, isCompleted)
                        : isCompleted
                          ? 100
                          : 0
                      const resumeState =
                        hydrated && !isCompleted ? getCourseResumeState(enrollment.course.id) : null
                      const learnHref = `/courses/${enrollment.course.slug}/learn`

                      return (
                        <div
                          key={enrollment.id}
                          onClick={() => router.push(learnHref)}
                          role="link"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              router.push(learnHref)
                            }
                          }}
                          className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 shadow-2xs hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group cursor-pointer"
                        >
                          <div>
                            {/* Course Thumbnail Image */}
                            {enrollment.course.thumbnail ? (
                              <div className="relative aspect-16/10 w-full overflow-hidden bg-slate-100">
                                <img
                                  src={resolveWebsiteAssetUrl(enrollment.course.thumbnail)}
                                  alt={enrollment.course.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                                  loading="lazy"
                                />
                                <div className="absolute top-2.5 left-2.5">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md shadow-xs ${isCompleted
                                      ? 'bg-emerald-500/95 text-white border-emerald-400'
                                      : 'bg-amber-500/95 text-white border-amber-400'
                                      }`}
                                  >
                                    {isCompleted ? 'Completed' : 'In Progress'}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="p-5 pb-0 flex items-center justify-between">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${isCompleted
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }`}
                                >
                                  {isCompleted ? 'Completed' : 'Ongoing • In Progress'}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">
                                  {enrollment.course.duration || '48 Hours'}
                                </span>
                              </div>
                            )}

                            {/* Card Body */}
                            <div className="p-5 space-y-3">
                              <h3 className="text-base font-bold font-['Plus_Jakarta_Sans'] text-slate-900 leading-snug group-hover:text-[#0056D2] transition-colors line-clamp-2">
                                {enrollment.course.title}
                              </h3>

                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                  {enrollment.course.category}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    (enrollment.course.deliveryMode || 'LIVE') === 'LIVE'
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {(enrollment.course.deliveryMode || 'LIVE') === 'LIVE'
                                    ? 'Live + Recorded'
                                    : 'Recorded'}
                                </span>
                                <span className="truncate max-w-[140px]">
                                  Mentor: {enrollment.course.instructor || 'Senior Architect'}
                                </span>
                              </div>

                              {(enrollment.batch?.name ||
                                (enrollment.recordedCount ?? 0) > 0 ||
                                (enrollment.upcomingCount ?? 0) > 0) && (
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 space-y-1">
                                  {enrollment.batch?.name && (
                                    <p className="font-semibold text-slate-800 truncate">
                                      Cohort: {enrollment.batch.name}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-3 text-[11px]">
                                    <span className="font-semibold text-emerald-700">
                                      {enrollment.recordedCount ?? 0} Recorded Replays
                                    </span>
                                    {(enrollment.course.deliveryMode || 'LIVE') === 'LIVE' && (
                                      <span className="font-semibold text-blue-700">
                                        {enrollment.upcomingCount ?? 0} Upcoming Live
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Progress Indicator */}
                              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                                <div className="flex items-center justify-between text-xs font-medium">
                                  <span className="text-slate-600">Progress</span>
                                  <span className={`font-bold ${isCompleted ? 'text-emerald-600' : 'text-blue-600'}`}>
                                    {progressPct}% Completed
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-500' : 'bg-[#155EEF]'
                                      }`}
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                                {resumeState?.lectureTitle && (
                                  <p className="text-[11px] text-slate-500 truncate pt-0.5">
                                    Last watched: <span className="font-medium text-slate-700">{resumeState.lectureTitle}</span>
                                    {resumeState.currentTime > 1 ? ` · ${formatResumeTime(resumeState.currentTime)}` : ''}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          {isCompleted && (
                            <div className="p-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  const cert = coursesData.certificates.find(
                                    (c) => c.courseSlug === enrollment.course.slug
                                  )
                                  if (cert) {
                                    setSelectedCertificate(cert)
                                  } else {
                                    setActiveTab('certificates')
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer"
                              >
                                <Certificate size={16} />
                                <span>View Certificate</span>
                              </button>

                              <span className="text-xs font-semibold text-slate-600 group-hover:text-blue-600">
                                Review Materials →
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ─── TAB 3: CERTIFICATES ─────────────────────────────────────────── */}
            {activeTab === 'certificates' && (
              <div className="w-full flex-1 flex flex-col justify-start">
                {coursesData.certificates.length === 0 ? (
                  <div className="p-8 sm:p-14 rounded-3xl bg-white border border-dashed border-slate-300 text-center space-y-3 my-8 max-w-2xl mx-auto w-full">
                    <Certificate size={32} className="text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-900">No certificates issued yet</h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                      Complete your active courses to receive verifiable digital certificates signed by CareerCatch and
                      academic partners.
                    </p>
                  </div>
                ) : filteredCertificates.length === 0 ? (
                  <div className="p-8 sm:p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3 my-8 max-w-lg mx-auto w-full shadow-2xs">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                      <Certificate size={24} />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">No certificates match your search</h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                      We couldn&apos;t find any certificates matching &quot;{searchQuery}&quot;.
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      <X size={14} weight="bold" />
                      <span>Clear Search</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCertificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <Certificate size={22} weight="duotone" />
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-bold text-purple-700 uppercase tracking-wider block">
                              ID: {cert.id}
                            </span>
                            <h4 className="text-sm font-bold text-slate-900 mt-1 leading-snug">
                              {cert.courseTitle}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-500">
                            Issued to <strong className="text-slate-700">{cert.studentName}</strong> on{' '}
                            {new Date(cert.completedDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setSelectedCertificate(cert)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <ShieldCheck size={14} weight="bold" />
                            <span>View Certificate</span>
                          </button>

                          <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                            <CheckCircle size={12} weight="fill" />
                            <span>Verified</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ─── TAB 4: COURSE DEMO REQUESTS ─────────────────────────────────── */}
            {activeTab === 'demos' && (
              <div className="w-full flex-1 flex flex-col justify-start">
                {coursesData.demoBookings.length === 0 ? (
                  <div className="p-8 sm:p-14 rounded-3xl bg-white border border-dashed border-slate-300 text-center space-y-3 my-8 max-w-2xl mx-auto w-full">
                    <VideoCamera size={32} className="text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-900">No demo requests yet</h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                      Want to preview a course before enrolling? Explore available programs below and request
                      limited-time demo access.
                    </p>
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors"
                    >
                      <Sparkle size={15} weight="fill" />
                      <span>Explore Courses</span>
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {coursesData.demoBookings.map((demo) => (
                      <div
                        key={demo.id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {demo.status || 'PENDING'}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">Course Demo</span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900">
                          {demo.courseInterest || 'Course Demo Access'}
                        </h4>

                        <div className="text-xs text-slate-600 space-y-1">
                          <div className="flex items-center gap-2">
                            <CalendarBlank size={14} className="text-blue-600" />
                            <span>
                              Start Date:{' '}
                              {demo.preferredDate
                                ? new Date(demo.preferredDate).toLocaleDateString()
                                : 'To be confirmed'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock size={14} className="text-blue-600" />
                            <span>Duration: {demo.preferredTime || '24 Hours Demo Access'}</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Course Portal</span>
                          <span className="text-xs font-bold text-blue-600">Demo Access</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ─── CERTIFICATE MODAL ────────────────────────────────────────────── */}
      {selectedCertificate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs font-['Inter']">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
            <button
              onClick={() => setSelectedCertificate(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={20} weight="bold" />
            </button>

            {/* Certificate Preview Card */}
            <div className="border-4 border-double border-amber-600/40 rounded-2xl p-6 sm:p-8 bg-gradient-to-b from-amber-50/40 to-white text-center space-y-4">
              <div className="flex justify-center items-center gap-2 text-blue-700 font-extrabold tracking-wider uppercase text-xs">
                <Certificate size={20} weight="fill" className="text-amber-500" />
                <span>CareerCatch Certificate of Excellence</span>
              </div>

              <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">
                This credential certifies that
              </p>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101B3C] font-['Plus_Jakarta_Sans']">
                {selectedCertificate.studentName}
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                has successfully completed all requirements, practical lab assignments, and production capstone deliverables for
              </p>

              <h3 className="text-lg sm:text-xl font-bold text-blue-700 font-['Plus_Jakarta_Sans']">
                {selectedCertificate.courseTitle}
              </h3>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
                <div>
                  <span className="block text-[10px] uppercase text-slate-400">Date Issued</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(selectedCertificate.completedDate).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-slate-400">Credential ID</span>
                  <span className="font-mono font-bold text-slate-800">{selectedCertificate.id}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-slate-400">Verified By</span>
                  <span className="font-semibold text-slate-800">CareerCatch Academic Board</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-emerald-600 font-bold flex items-center gap-1.5">
                <ShieldCheck size={18} weight="fill" />
                <span>Cryptographically Verified Credential</span>
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <DownloadSimple size={16} weight="bold" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href)
                    showToast.success('Certificate verification link copied to clipboard!')
                  }}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShareNetwork size={16} />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
