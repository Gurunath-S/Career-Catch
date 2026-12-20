'use client'

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Star,
  ArrowRight,
  CaretLeft,
  CaretRight,
} from '@phosphor-icons/react'
import type { Course } from '@careercatch/shared-types'
import type { CareerRoleDef } from '@/lib/exploreCatalog'
import { doesCourseMatchSkill } from '@/lib/exploreCatalog'

interface RoleHorizontalSectionProps {
  role: CareerRoleDef
  courses: Course[]
  isHighlighted?: boolean
}

export function RoleHorizontalSection({
  role,
  courses,
  isHighlighted = false,
}: RoleHorizontalSectionProps) {
  const [selectedSkill, setSelectedSkill] = useState<string>('All')
  const [selectedLevel, setSelectedLevel] = useState<string>('All')
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'newest'>('popular')

  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  // Derive unique skill filter pills from the courses in this role
  const roleSkills = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const c of courses) {
      for (const raw of c.skills || []) {
        const s = raw.trim()
        if (!s) continue
        const key = s.toLowerCase()
        const prev = counts.get(key)
        if (prev) prev.count += 1
        else counts.set(key, { label: s, count: 1 })
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 7)
      .map((entry) => entry.label)
  }, [courses])

  // Apply this section's own local filters
  const filteredCourses = useMemo(() => {
    return courses
      .filter((c) => {
        if (selectedSkill !== 'All' && !doesCourseMatchSkill(c, selectedSkill)) {
          return false
        }
        if (selectedLevel !== 'All' && c.level?.toLowerCase() !== selectedLevel.toLowerCase()) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0)
        if (sortBy === 'newest') return b.id - a.id
        return (b.reviews || 0) - (a.reviews || 0)
      })
  }, [courses, selectedSkill, selectedLevel, sortBy])

  const updateScrollButtons = useCallback(() => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 10)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10)
  }, [])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0
    }
    updateScrollButtons()
    window.addEventListener('resize', updateScrollButtons)
    return () => window.removeEventListener('resize', updateScrollButtons)
  }, [filteredCourses, updateScrollButtons])

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return
    const scrollAmount = 320 * 2
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    })
  }

  const hasActiveSectionFilters =
    selectedSkill !== 'All' || selectedLevel !== 'All' || sortBy !== 'popular'

  const resetSectionFilters = () => {
    setSelectedSkill('All')
    setSelectedLevel('All')
    setSortBy('popular')
  }

  if (courses.length === 0) return null

  return (
    <section
      id={`role-${role.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
      className="space-y-4"
    >
      {/* ─── Clean Borderless Section Header + Scroll Controls ─── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-bold text-[#101B3C] tracking-tight">
              {role.label}
            </h2>
            {isHighlighted && (
              <span className="text-[11px] font-semibold text-[#0056D2] bg-blue-50 px-2.5 py-0.5 rounded-full">
                Selected role
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            {role.description}
          </p>
        </div>

        {/* Minimal Horizontal Scroll Arrows */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleScroll('left')}
            disabled={!canScrollLeft}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
              canScrollLeft
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 cursor-pointer'
                : 'border-slate-200 bg-white text-slate-300 cursor-not-allowed'
            }`}
            title={`Scroll ${role.label} left`}
            aria-label={`Scroll ${role.label} left`}
          >
            <CaretLeft size={15} weight="bold" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll('right')}
            disabled={!canScrollRight}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
              canScrollRight
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 cursor-pointer'
                : 'border-slate-200 bg-white text-slate-300 cursor-not-allowed'
            }`}
            title={`Scroll ${role.label} right`}
            aria-label={`Scroll ${role.label} right`}
          >
            <CaretRight size={15} weight="bold" />
          </button>
        </div>
      </div>

      {/* ─── Clean Pill Filters Row (Skills + Level + Sort) ─── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {['All', ...roleSkills].map((skill) => {
            const active = selectedSkill === skill
            return (
              <button
                key={skill}
                type="button"
                onClick={() => setSelectedSkill(skill)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {skill === 'All' ? 'All' : skill}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            aria-label={`Filter ${role.label} by skill level`}
            className="px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0056D2] cursor-pointer"
          >
            <option value="All">All levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={`Sort ${role.label} courses`}
            className="px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0056D2] cursor-pointer"
          >
            <option value="popular">Most popular</option>
            <option value="rating">Highest rated</option>
            <option value="newest">Newest</option>
          </select>

          {hasActiveSectionFilters && (
            <button
              type="button"
              onClick={resetSectionFilters}
              className="text-xs font-semibold text-[#0056D2] hover:underline px-1.5 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ─── Clean Horizontal Scrolling Course Cards ─── */}
      {filteredCourses.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 py-8 px-6 text-center">
          <p className="text-sm font-semibold text-slate-800 mb-1">
            No matching {role.label} courses
          </p>
          <p className="text-xs text-slate-500 mb-3">
            Try clearing the active skill or level filter for this section.
          </p>
          <button
            type="button"
            onClick={resetSectionFilters}
            className="px-4 py-1.5 rounded-full bg-[#0056D2] text-white text-xs font-semibold hover:bg-[#00419e] transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div
          ref={scrollRef}
          onScroll={updateScrollButtons}
          className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 pt-0.5 scrollbar-none scroll-smooth snap-x"
        >
          {filteredCourses.map((c) => {
            const targetSlug = c.slug || String(c.id)
            return (
              <Link
                key={c.id}
                href={`/courses/${targetSlug}`}
                className="w-[265px] sm:w-[295px] shrink-0 snap-start bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden group cursor-pointer p-3"
              >
                <div>
                  {/* Thumbnail */}
                  <div className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-slate-100 mb-3">
                    {c.thumbnail ? (
                      <img
                        src={c.thumbnail}
                        alt={c.title}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-600 font-bold text-xs uppercase">
                        {c.category}
                      </div>
                    )}
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                        (c.deliveryMode || 'LIVE') === 'LIVE'
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-900/90 text-white'
                      }`}
                    >
                      {(c.deliveryMode || 'LIVE') === 'LIVE' ? 'Live + Recorded' : 'Recorded'}
                    </span>
                  </div>

                  {/* Partner / Category */}
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-4 h-4 rounded bg-[#0056D2] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                      {(c.partner || 'C').charAt(0).toUpperCase()}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {c.partner || 'CareerCatch'} · {c.category}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm font-bold font-['Plus_Jakarta_Sans'] text-slate-900 group-hover:text-[#0056D2] transition-colors line-clamp-2 leading-snug min-h-[2.4rem]">
                    {c.title}
                  </h3>

                  <p className="text-[11px] text-slate-500 mt-1 truncate">
                    {c.level} · {c.certificateType || 'Course'}
                  </p>
                </div>

                {/* Clean Meta & Price Footer */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                      <Star size={12} weight="fill" className="text-amber-500" />
                      <span>{c.rating || 4.8}</span>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-bold text-slate-900">
                      ₹{c.price.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-[#0056D2] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>Explore</span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
