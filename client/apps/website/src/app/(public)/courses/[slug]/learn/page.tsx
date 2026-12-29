'use client'

import { use, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { apiService, CourseWorkspaceData } from '@/services/api'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import { useStudentAuth } from '@/context/StudentAuthContext'
import CourseLearnPlayer from '@/components/player/CourseLearnPlayer'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { AuthModal } from '@/components/modals/AuthModal'
import { ArrowLeft, Lock, SignIn, CreditCard } from '@phosphor-icons/react'

export default function CourseLearnPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter()
  const resolvedParams = use(params)
  const slug = resolvedParams.slug
  const { user, loading: authLoading } = useStudentAuth()

  useEffect(() => {
    if (IS_INFO_ONLY_MODE) {
      router.replace(`/courses/${slug}`)
    }
  }, [router, slug])

  const [workspace, setWorkspace] = useState<CourseWorkspaceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [gateError, setGateError] = useState<'unauthenticated' | 'unenrolled' | 'not_found' | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [initialSessionId, setInitialSessionId] = useState<number | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const s = new URLSearchParams(window.location.search).get('session')
      if (s && /^\d+$/.test(s)) {
        setInitialSessionId(parseInt(s, 10))
      }
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setGateError('unauthenticated')
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setGateError(null)

    apiService
      .getCourseWorkspace(slug)
      .then((data) => {
        if (!active) return
        setWorkspace(data)
        setGateError(null)
      })
      .catch((err: Error & { status?: number }) => {
        if (!active) return
        if (err.status === 401) setGateError('unauthenticated')
        else if (err.status === 404) setGateError('not_found')
        else setGateError('unenrolled')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug, user, authLoading])

  if (IS_INFO_ONLY_MODE) return null

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-[#1c1d1f] flex flex-col items-center justify-center text-white gap-3 font-['Inter']">
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-300">Verifying enrollment &amp; loading workspace...</p>
      </div>
    )
  }

  if (gateError === 'unauthenticated' || gateError === 'unenrolled') {
    const needsAuth = gateError === 'unauthenticated'
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between font-['Inter']">
        <Navbar />
        <main className="max-w-lg mx-auto py-20 px-4 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 text-[#0056D2] flex items-center justify-center mx-auto">
            <Lock size={28} weight="duotone" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            {needsAuth ? 'Sign In to Access Your Classes' : 'Paid Enrollment Required'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {needsAuth
              ? 'Please sign in to verify your cohort enrollment and unlock recorded replays and upcoming live sessions.'
              : 'This workspace contains paid cohort recordings and live class schedules. Enroll in an open batch to unlock all past recorded classes and upcoming live sessions.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {needsAuth ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-xs sm:text-sm font-bold hover:bg-[#00419e] transition-colors shadow-xs cursor-pointer"
              >
                <SignIn size={16} weight="bold" />
                <span>Sign In</span>
              </button>
            ) : (
              <Link
                href={`/courses/${slug}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-xs sm:text-sm font-bold hover:bg-[#00419e] transition-colors shadow-xs"
              >
                <CreditCard size={16} weight="bold" />
                <span>View Program &amp; Enroll</span>
              </Link>
            )}
            <Link
              href={`/courses/${slug}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft size={14} weight="bold" />
              <span>Course Overview &amp; Free Previews</span>
            </Link>
          </div>
        </main>
        <Footer />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialMode="login"
          onSuccess={() => setAuthModalOpen(false)}
        />
      </div>
    )
  }

  if (gateError === 'not_found' || !workspace?.course) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between font-['Inter']">
        <Navbar />
        <main className="max-w-md mx-auto py-24 px-4 text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 font-['Plus_Jakarta_Sans']">Course Not Found</h2>
          <p className="text-xs text-slate-500">
            We could not locate this course. Please check your enrolled programs in My Learning.
          </p>
          <Link
            href="/my-learning"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-xs font-bold hover:bg-[#00419e] transition-colors shadow-xs"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Go to My Learning</span>
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <CourseLearnPlayer
      course={workspace.course}
      sessions={workspace.sessions}
      batch={workspace.batch}
      initialSessionId={initialSessionId}
    />
  )
}
