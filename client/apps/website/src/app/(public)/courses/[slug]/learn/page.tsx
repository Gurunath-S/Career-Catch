'use client'

import React, { use, useState, useEffect } from 'react'
import Link from 'next/link'
import { apiService } from '@/services/api'
import { COURSES } from '@/lib/constants'
import { Course } from '@careercatch/shared-types'
import CourseLearnPlayer from '@/components/player/CourseLearnPlayer'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { ArrowLeft } from '@phosphor-icons/react'

export default function CourseLearnPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params)
  const slug = resolvedParams.slug

  const fallbackCourse = COURSES.find((c) => c.slug === slug || String(c.id) === slug) || null
  const [course, setCourse] = useState<Course | null>(fallbackCourse)
  const [loading, setLoading] = useState(!fallbackCourse)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await apiService.getCourseBySlug(slug)
        if (active) {
          if (data) {
            setCourse(data)
          } else {
            const fallback = COURSES.find((c) => c.slug === slug || String(c.id) === slug) || null
            setCourse(fallback)
          }
        }
      } catch {
        if (active) {
          const fallback = COURSES.find((c) => c.slug === slug || String(c.id) === slug) || null
          setCourse(fallback)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1c1d1f] flex flex-col items-center justify-center text-white gap-3 font-['Inter']">
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-300">Loading your learning workspace...</p>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between font-['Inter']">
        <Navbar />
        <main className="max-w-md mx-auto py-24 px-4 text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 font-['Plus_Jakarta_Sans']">Course Not Found</h2>
          <p className="text-xs text-slate-500">
            We could not locate this enrolled course. Please check your enrolled courses in My Learning.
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

  return <CourseLearnPlayer course={course} />
}
