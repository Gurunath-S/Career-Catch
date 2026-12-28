'use client'

import { useState, useEffect, useRef, useMemo, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import { MagnifyingGlass, X, ArrowRight } from '@phosphor-icons/react'
import { COURSES } from '@/lib/constants'
import { apiService } from '@/services/api'
import type { Course } from '@careercatch/shared-types'

export const RECENTLY_VIEWED_KEY = 'careercatch_recently_viewed'

const TRENDING_SEARCHES = [
  'full stack',
  'python',
  'react',
  'machine learning',
  'aws cloud',
  'data science',
  'docker',
  'ui/ux design',
  'next.js',
  'devops',
  'typescript',
  'sql',
]

const CURATED_SUGGESTION_PHRASES = [
  'full stack web development',
  'full stack developer',
  'mern full stack web development',
  'react & node.js advanced',
  'data science & machine learning',
  'python programming',
  'cloud computing with aws',
  'devops & ci/cd pipeline',
  'ui/ux design masterclass',
  'figma design systems',
  'kubernetes & docker',
  'deep learning specialization',
]

export function recordRecentlyViewedCourse(course: Pick<Course, 'id' | 'slug'>) {
  if (typeof window === 'undefined') return
  const key = course.slug || String(course.id)
  if (!key) return
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY)
    const parsed: string[] = raw ? JSON.parse(raw) : []
    const cleaned = Array.isArray(parsed) ? parsed.filter((item) => item !== key) : []
    const updated = [key, ...cleaned].slice(0, 6)
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated))
  } catch {
    // ignore storage errors
  }
}

interface NavbarSearchProps {
  onFocusSearch?: () => void
}

export function NavbarSearch({ onFocusSearch }: NavbarSearchProps) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [courses, setCourses] = useState<Course[]>(COURSES)
  const [recentSlugs, setRecentSlugs] = useState<string[]>([])
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Fetch live courses once for up-to-date search results
  useEffect(() => {
    let active = true
    apiService
      .getCourses()
      .then((data) => {
        if (active && data && data.length > 0) {
          setCourses(data)
        }
      })
      .catch(() => {
        // fallback to static COURSES
      })
    return () => {
      active = false
    }
  }, [])

  // Read recently viewed courses whenever the search panel opens
  useEffect(() => {
    if (!searchFocused || typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) {
        setRecentSlugs(parsed.filter((item): item is string => typeof item === 'string'))
      }
    } catch {
      setRecentSlugs([])
    }
  }, [searchFocused])

  // Close on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchFocused(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const queryClean = searchQuery.trim().toLowerCase()

  // Dynamic keyword suggestions when typing
  const suggestions = useMemo(() => {
    if (!queryClean) return []

    const pool = new Set<string>(CURATED_SUGGESTION_PHRASES)
    for (const term of TRENDING_SEARCHES) pool.add(term)
    for (const c of courses) {
      if (c.title) pool.add(c.title.toLowerCase())
      if (c.category) pool.add(c.category.toLowerCase())
      for (const sk of c.skills || []) {
        if (sk) pool.add(sk.toLowerCase())
      }
    }

    const words = queryClean.split(/\s+/).filter(Boolean)
    const all = Array.from(pool).filter((item) => {
      if (item === queryClean) return false
      return words.every((w) => item.includes(w))
    })

    // Sort prefix matches first, then shorter/tighter matches
    all.sort((a, b) => {
      const aStarts = a.startsWith(queryClean) ? 0 : 1
      const bStarts = b.startsWith(queryClean) ? 0 : 1
      if (aStarts !== bStarts) return aStarts - bStarts
      return a.length - b.length
    })

    return all.slice(0, 7)
  }, [queryClean, courses])

  // Matching courses when typing
  const matchedCourses = useMemo(() => {
    if (!queryClean) return []
    const words = queryClean.split(/\s+/).filter(Boolean)
    return courses
      .filter((c) => {
        const haystack = [
          c.title,
          c.category,
          c.instructor,
          c.partner,
          ...(c.skills || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return words.every((w) => haystack.includes(w))
      })
      .slice(0, 4)
  }, [queryClean, courses])

  // Recently viewed courses (falls back to top 4 courses if user hasn't viewed any yet)
  const recentlyViewedCourses = useMemo(() => {
    const resolved: Course[] = []
    const seen = new Set<string | number>()

    for (const key of recentSlugs) {
      const found = courses.find((c) => c.slug === key || String(c.id) === key)
      if (found && !seen.has(found.id)) {
        resolved.push(found)
        seen.add(found.id)
      }
      if (resolved.length >= 4) break
    }

    if (resolved.length < 4) {
      for (const c of courses) {
        if (!seen.has(c.id)) {
          resolved.push(c)
          seen.add(c.id)
        }
        if (resolved.length >= 4) break
      }
    }

    return resolved
  }, [recentSlugs, courses])

  const navigateToSearch = (term: string) => {
    setSearchFocused(false)
    const clean = term.trim()
    if (clean) {
      router.push(`/courses?search=${encodeURIComponent(clean)}`)
    } else {
      router.push('/courses')
    }
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    navigateToSearch(searchQuery)
  }

  return (
    <div ref={containerRef} className="flex-1 max-w-md hidden md:block relative">
      <form onSubmit={handleSearchSubmit} className="relative w-full">
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onFocus={() => {
            setSearchFocused(true)
            onFocusSearch?.()
          }}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setSearchFocused(true)
          }}
          placeholder="What do you want to learn?"
          aria-label="Search courses, skills, and technologies"
          className={`w-full pl-4 ${
            searchQuery ? 'pr-18' : 'pr-11'
          } py-2 rounded-full border text-xs sm:text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none transition-all ${
            searchFocused
              ? 'border-[#0056D2] ring-2 ring-[#0056D2]/20 bg-white'
              : 'border-slate-300 bg-slate-50/60 hover:bg-white'
          }`}
        />

        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              inputRef.current?.focus()
            }}
            aria-label="Clear search"
            className="absolute right-10 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={13} weight="bold" />
          </button>
        )}

        <button
          type="submit"
          className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white flex items-center justify-center transition-colors cursor-pointer"
          title="Search"
          aria-label="Search available courses"
        >
          <MagnifyingGlass size={15} weight="bold" />
        </button>
      </form>

      <AnimatePresence>
        {searchFocused && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-[calc(100%+10px)] w-[min(680px,calc(100vw-14rem))] lg:w-[700px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-50"
          >
            {queryClean.length === 0 ? (
              /* ─── Empty Query View: Trending + Recently Viewed ─── */
              <div className="p-5 sm:p-6 space-y-6">
                {/* Trending on CareerCatch */}
                <div>
                  <h3 className="font-['Plus_Jakarta_Sans'] text-xs font-bold text-slate-900 mb-3">
                    Trending on CareerCatch
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {TRENDING_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => navigateToSearch(term)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 hover:text-[#0056D2] text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recently Viewed */}
                <div>
                  <h3 className="font-['Plus_Jakarta_Sans'] text-xs font-bold text-slate-900 mb-3">
                    {recentSlugs.length > 0 ? 'Recently viewed' : 'Popular courses'}
                  </h3>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {recentlyViewedCourses.map((course) => (
                      <Link
                        key={course.id}
                        href={`/courses/${course.slug || course.id}`}
                        onClick={() => setSearchFocused(false)}
                        className="group rounded-xl border border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-md transition-all p-2.5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-16/10 rounded-lg overflow-hidden bg-slate-100 mb-2.5">
                            <img
                              src={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                              alt={course.title}
                              className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                            />
                          </div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="w-4 h-4 rounded bg-[#0056D2] text-white text-[9px] font-extrabold flex items-center justify-center shrink-0">
                              {(course.partner || 'C').charAt(0).toUpperCase()}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 truncate">
                              {course.partner || 'CareerCatch'}
                            </span>
                          </div>
                          <h4 className="font-['Plus_Jakarta_Sans'] text-xs font-bold text-slate-900 group-hover:text-[#0056D2] line-clamp-2 leading-snug mb-2">
                            {course.title}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {course.level} · {course.certificateType || 'Course'}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ─── Active Typing View: Search Suggestions + Matching Courses ─── */
              <div className="py-4">
                {suggestions.length > 0 || matchedCourses.length > 0 ? (
                  <>
                    {suggestions.length > 0 && (
                      <div className="mb-3">
                        <div className="px-5 pb-2 text-xs font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                          Search Suggestions
                        </div>
                        <div>
                          {suggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => navigateToSearch(suggestion)}
                              className="w-full px-5 py-2 flex items-center gap-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer group"
                            >
                              <MagnifyingGlass
                                size={15}
                                weight="bold"
                                className="text-slate-400 group-hover:text-[#0056D2] shrink-0"
                              />
                              <span className="text-xs sm:text-sm font-medium text-slate-800 group-hover:text-[#0056D2] truncate">
                                {suggestion}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {matchedCourses.length > 0 && (
                      <div className={suggestions.length > 0 ? 'pt-3 border-t border-slate-100' : ''}>
                        <div className="px-5 pb-2 text-xs font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                          Courses
                        </div>
                        <div>
                          {matchedCourses.map((c) => (
                            <Link
                              key={c.id}
                              href={`/courses/${c.slug || c.id}`}
                              onClick={() => {
                                setSearchFocused(false)
                                setSearchQuery('')
                              }}
                              className="px-5 py-2.5 flex items-center gap-3.5 hover:bg-blue-50/50 transition-colors group"
                            >
                              <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200/80 overflow-hidden shrink-0">
                                <img
                                  src={c.thumbnail || '/images/courses/fullstack-web.jpg'}
                                  alt={c.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-['Plus_Jakarta_Sans'] text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0056D2] truncate">
                                  {c.title}
                                </h4>
                                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                  {c.certificateType || 'Course'} · {c.instructor}
                                </p>
                              </div>
                              <span className="text-xs font-bold text-slate-800 shrink-0">
                                ₹{c.price.toLocaleString('en-IN')}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-3 mt-2 px-5 border-t border-slate-100 flex items-center justify-between">
                      <Link
                        href={`/courses?search=${encodeURIComponent(searchQuery.trim())}`}
                        onClick={() => setSearchFocused(false)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0056D2] hover:underline py-1"
                      >
                        <span>View all results for &ldquo;{searchQuery.trim()}&rdquo;</span>
                        <ArrowRight size={13} weight="bold" />
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="p-6 text-center space-y-1.5">
                    <p className="text-xs sm:text-sm font-semibold text-slate-700">
                      No courses found for &ldquo;{searchQuery.trim()}&rdquo;
                    </p>
                    <p className="text-xs text-slate-400">
                      Try searching for Full Stack, Python, React, AWS, or UI/UX
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
