'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Star,
  Clock,
  ArrowRight,
  CaretLeft,
  CaretRight,
  Play,
  PlayCircle,
  PencilSimple,
  Sparkle,
  Target,
  Fire,
  Lightning,
  Cpu,
  Code,
  Palette,
  ChartLine,
  ShieldCheck,
  Desktop,
  Compass,
  type Icon,
} from '@phosphor-icons/react'
import { COURSES } from '@/lib/constants'
import { apiService, UpcomingClassItem } from '@/services/api'
import { useStudentAuth } from '@/context/StudentAuthContext'
import type { Course, StudentProfile } from '@careercatch/shared-types'

interface EnrolledCourseItem {
  id: number
  courseId: number
  status: string
  recordedCount?: number
  upcomingCount?: number
  batch?: {
    id: number
    name: string
  } | null
  course: {
    id: number
    title: string
    slug: string
    category: string
    duration: string
    deliveryMode?: 'LIVE' | 'RECORDED'
    instructor: string
    thumbnail?: string
    price: number
  }
}

interface RecommendationResult {
  type: 'goals' | 'role' | 'popular'
  title: string
  subtitle: string
  badge: string
  icon: Icon
  courses: Course[]
}

// ─── Target Role Recommendation Logic ──────────────────────────────────────────
function computeRoleRecommendations(
  courses: Course[],
  profile: StudentProfile | null
): RecommendationResult {
  // Collect target roles without duplicates
  const targetRoles = Array.from(
    new Set(
      [
        ...(profile?.desiredRoles || []),
        profile?.interestedCourse,
        profile?.currentRole,
      ]
        .map((r) => (r || '').trim())
        .filter(Boolean)
    )
  )

  const primaryRole = targetRoles[0] || ''
  const primaryRoleLower = primaryRole.toLowerCase()

  if (primaryRole) {
    const scored = courses.map((course) => {
      let score = 0
      const title = (course.title || '').toLowerCase()
      const category = (course.category || '').toLowerCase()

      // Primary role exact/fuzzy match
      if (title.includes(primaryRoleLower) || category.includes(primaryRoleLower)) score += 20

      // Domain-specific alignments
      if (primaryRoleLower.includes('cloud') || primaryRoleLower.includes('devops')) {
        if (category.includes('cloud') || title.includes('cloud') || title.includes('aws')) score += 18
        if (category.includes('devops') || title.includes('devops') || title.includes('cicd')) score += 16
      }
      if (
        primaryRoleLower.includes('full stack') ||
        primaryRoleLower.includes('developer') ||
        primaryRoleLower.includes('software')
      ) {
        if (category.includes('full stack') || title.includes('full stack')) score += 18
        if (title.includes('react') || title.includes('node')) score += 12
      }
      if (primaryRoleLower.includes('frontend')) {
        if (category.includes('full stack') || title.includes('react') || title.includes('web')) score += 18
      }
      if (primaryRoleLower.includes('backend')) {
        if (category.includes('full stack') || category.includes('cloud') || title.includes('node')) score += 18
      }
      if (
        primaryRoleLower.includes('data') ||
        primaryRoleLower.includes('machine learning') ||
        primaryRoleLower.includes('ai')
      ) {
        if (category.includes('data') || title.includes('data') || title.includes('machine learning')) score += 18
        if (title.includes('python')) score += 14
      }
      if (primaryRoleLower.includes('design') || primaryRoleLower.includes('ui') || primaryRoleLower.includes('ux')) {
        if (category.includes('design') || category.includes('ui/ux') || title.includes('ui/ux')) score += 20
      }
      if (primaryRoleLower.includes('student') || primaryRoleLower.includes('fresher')) {
        if (course.level === 'Beginner') score += 10
      }

      return { course, score }
    })

    const matchedCourses = scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((s) => s.course)

    if (matchedCourses.length > 0) {
      return {
        type: 'goals',
        title: 'Recommended for You',
        subtitle: `Personalized matches for your career goals in "${primaryRole}"`,
        badge: `Target Role: ${primaryRole}`,
        icon: Target,
        courses: matchedCourses,
      }
    }
  }

  // Fallback if no role matched or specified
  const sortedPopular = courses.slice().sort((a, b) => {
    const aWeight = (a.rating || 4.5) * (a.reviews || 10)
    const bWeight = (b.rating || 4.5) * (b.reviews || 10)
    return bWeight - aWeight
  })

  return {
    type: 'popular',
    title: 'Most Popular & Trending Programs',
    subtitle: 'Highest-rated programs chosen by 10,000+ learners across top tech companies',
    badge: 'Popular by Student Reviews & Enrollments',
    icon: Fire,
    courses: sortedPopular,
  }
}

// ─── Skill Matching Helper ───────────────────────────────────────────────────
function getCourseSkillScore(course: Course, skill: string): number {
  const normSkill = skill.toLowerCase().trim()
  const cTitle = (course.title || '').toLowerCase()
  const cCat = (course.category || '').toLowerCase()
  const cSkills = (course.skills || []).map((s) => s.toLowerCase().trim())

  if (cSkills.some((s) => s.includes(normSkill) || normSkill.includes(s))) {
    return 15
  }
  if (cTitle.includes(normSkill) || cCat.includes(normSkill)) {
    return 12
  }

  const tokens = normSkill
    .split(/[\s,&/()]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !['and', 'with', 'the', 'for'].includes(t))

  let score = 0
  for (const token of tokens) {
    if (cSkills.some((s) => s.includes(token))) score += 6
    if (cTitle.includes(token)) score += 8
    if (cCat.includes(token)) score += 4
  }

  return score
}

// ─── Horizontal Course Cards Row Component ─────────────────────────────────────
function HorizontalCoursesRow({
  title,
  subtitle,
  courses,
  exploreHref,
  exploreLabel,
  skillFilterTags,
  activeSkillTag,
  onSelectSkillTag,
  profileSkills,
}: {
  title: string
  subtitle: string
  courses: Course[]
  exploreHref?: string
  exploreLabel?: string
  skillFilterTags?: string[]
  activeSkillTag?: string
  onSelectSkillTag?: (tag: string) => void
  profileSkills?: string[]
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollButtons = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 10)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10)
  }

  useEffect(() => {
    updateScrollButtons()
    window.addEventListener('resize', updateScrollButtons)
    return () => window.removeEventListener('resize', updateScrollButtons)
  }, [courses])

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return
    const scrollAmount = 340 * 2
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    })
  }

  if (courses.length === 0) return null

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-blue-100">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] tracking-tight">
            {title}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            {subtitle}
          </p>
        </div>

        {/* Action Controls: View All Link + Horizontal Scroll Buttons */}
        <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
          {exploreHref && (
            <Link
              href={exploreHref}
              className="text-xs font-bold text-[#0056D2] hover:text-[#00419e] hover:underline flex items-center gap-1 transition-colors"
            >
              <span>{exploreLabel || 'Explore More'}</span>
              <ArrowRight size={13} weight="bold" />
            </Link>
          )}

          {/* Scroll Navigation Chevrons */}
          <div className={`hidden sm:flex items-center gap-1.5 ${exploreHref ? 'pl-2 border-l border-slate-200' : ''}`}>
            <button
              type="button"
              onClick={() => handleScroll('left')}
              disabled={!canScrollLeft}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${canScrollLeft
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 shadow-xs'
                : 'border-slate-200 bg-slate-100/60 text-slate-300 cursor-not-allowed'
                }`}
              title="Scroll left"
              aria-label="Scroll left"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              disabled={!canScrollRight}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${canScrollRight
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 shadow-xs'
                : 'border-slate-200 bg-slate-100/60 text-slate-300 cursor-not-allowed'
                }`}
              title="Scroll right"
              aria-label="Scroll right"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
        </div>
      </div>

      {/* Optional Interactive Skill Filter Pills */}
      {skillFilterTags && skillFilterTags.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
          {skillFilterTags.map((tag) => {
            const isSelected = (activeSkillTag || 'All Skills') === tag
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectSkillTag?.(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${isSelected
                  ? 'bg-[#0056D2] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                  }`}
              >
                {tag}
              </button>
            )
          })}
        </div>
      )}

      {/* Horizontal Scrollable Row of Course Cards */}
      <div
        ref={scrollRef}
        onScroll={updateScrollButtons}
        className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scrollbar-none scroll-smooth snap-x"
      >
        {courses.map((course) => (
          <Link
            key={course.id}
            href={`/courses/${course.slug || course.id}`}
            className="w-[270px] sm:w-[310px] shrink-0 snap-start bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-lg hover:border-blue-300 transition-all duration-200 flex flex-col justify-between overflow-hidden group cursor-pointer"
          >
            <div>
              {/* Thumbnail with overlay tags */}
              <div className="relative aspect-16/10 overflow-hidden bg-slate-100 block">
                <img
                  src={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                  alt={course.title}
                  className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                  loading="lazy"
                />
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-2">
                <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
                  {course.category}
                </span>
                <h4 className="font-['Plus_Jakarta_Sans'] font-extrabold text-sm sm:text-base text-slate-900 group-hover:text-[#0056D2] transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
                  {course.title}
                </h4>

                {/* Instructor Row */}
                <div className="flex items-center gap-2">
                  <img
                    src={course.instructorAvatar || '/images/faculty/ravi-kumar.jpg'}
                    alt={course.instructor}
                    className="w-6 h-6 rounded-full object-cover ring-1 ring-blue-100 shrink-0"
                  />
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {course.instructor}
                  </span>
                </div>

                {/* Rating & Duration */}
                <div className="flex items-center gap-3 text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1 text-amber-600 font-bold">
                    <Star size={13} weight="fill" />
                    <span>{course.rating || 4.8}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock size={13} />
                    <span>{course.duration || '48 Hours'}</span>
                  </span>
                  <span>•</span>
                  <span className="text-[11px] font-medium text-slate-400 capitalize">
                    {course.level || 'Beginner'}
                  </span>
                </div>

                {/* Course Skills Badges */}
                {course.skills && course.skills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                    {course.skills.slice(0, 3).map((sk) => {
                      const isMatchedSkill = profileSkills?.some((ps) =>
                        ps.toLowerCase().includes(sk.toLowerCase()) || sk.toLowerCase().includes(ps.toLowerCase())
                      )
                      return (
                        <span
                          key={sk}
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium transition-colors ${isMatchedSkill
                            ? 'bg-blue-50 text-[#0056D2] font-semibold border border-blue-200'
                            : 'bg-slate-100 text-slate-600'
                            }`}
                        >
                          {sk}
                        </span>
                      )
                    })}
                    {course.skills.length > 3 && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        +{course.skills.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Card Footer: Pricing & Action */}
            <div className="p-4 pt-3 border-t border-slate-100/80 bg-slate-50/60 flex items-center justify-between gap-2">
              <div>
                <span className="text-xs text-slate-400 block line-through">
                  ₹{course.originalPrice?.toLocaleString('en-IN') || '9,999'}
                </span>
                <span className="text-sm sm:text-base font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                  ₹{course.price?.toLocaleString('en-IN') || '4,999'}
                </span>
              </div>

              <span className="px-3 py-1.5 rounded-lg bg-[#0056D2] group-hover:bg-[#00419e] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1">
                <span>View Program</span>
                <ArrowRight size={13} weight="bold" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

// ─── Data Constants for Rich Featured Shelves ────────────────────────────────
const DOMAIN_CARDS = [
  {
    id: 'cloud-devops',
    title: 'Cloud Computing & DevOps Architecture',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/cloud-aws.jpg',
    category: 'Cloud Computing',
    type: 'Professional Certificate',
    badge: 'Trending right now',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    slug: 'cloud-computing-aws',
    price: 5499,
    originalPrice: 10999,
  },
  {
    id: 'fullstack-web',
    title: 'Full Stack Web & Distributed Systems',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/fullstack-web.jpg',
    category: 'Full Stack',
    type: 'Professional Certificate',
    badge: 'Bestseller',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    slug: 'full-stack-web-development',
    price: 4999,
    originalPrice: 9999,
  },
  {
    id: 'uiux-design',
    title: 'UI/UX Design Systems Masterclass',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/uiux-design.jpg',
    category: 'UI/UX Design',
    type: 'Professional Certificate',
    badge: 'Recently updated',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    slug: 'uiux-design-masterclass',
    price: 3999,
    originalPrice: 7999,
  },
  {
    id: 'ai-ml',
    title: 'Data Science & Machine Learning Systems',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/datascience-ai.jpg',
    category: 'Data Science',
    type: 'Specialization',
    badge: 'Top AI program',
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
    slug: 'data-science-machine-learning',
    price: 5999,
    originalPrice: 11999,
  },
  {
    id: 'cybersecurity',
    title: 'Cybersecurity & Threat Defense Architecture',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/cloud-aws.jpg',
    category: 'Cybersecurity',
    type: 'Professional Certificate',
    badge: 'High demand',
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
    slug: 'cloud-computing-aws',
    price: 5299,
    originalPrice: 10499,
  },
  {
    id: 'mobile-dev',
    title: 'Mobile App Engineering & Cross-Platform',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/react-node.jpg',
    category: 'Mobile Development',
    type: 'Professional Certificate',
    badge: 'High growth',
    badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    slug: 'react-node-advanced',
    price: 4799,
    originalPrice: 9599,
  },
  {
    id: 'devops-eng',
    title: 'Enterprise DevOps & CI/CD Pipelines',
    partner: 'CareerCatch',
    thumbnail: '/images/courses/devops-cicd.jpg',
    category: 'DevOps',
    type: 'Professional Certificate',
    badge: 'Enterprise favorite',
    badgeColor: 'bg-sky-50 text-sky-800 border-sky-200',
    slug: 'devops-cicd-pipeline',
    price: 4499,
    originalPrice: 8999,
  },
]

function isUserDomainCard(
  card: typeof DOMAIN_CARDS[number],
  userRoles: string[],
  userSkills: string[] = []
): boolean {
  const combinedUserText = [
    ...(userRoles || []),
    ...(userSkills || []),
  ].join(' ').toLowerCase()

  if (!combinedUserText.trim()) return false

  const catLower = card.category.toLowerCase()
  const titleLower = card.title.toLowerCase()

  // 1. Cloud & AWS
  if (
    combinedUserText.includes('cloud') ||
    combinedUserText.includes('aws') ||
    combinedUserText.includes('azure') ||
    combinedUserText.includes('gcp')
  ) {
    if (catLower.includes('cloud') || titleLower.includes('cloud') || titleLower.includes('aws')) {
      return true
    }
  }

  // 2. DevOps & SRE
  if (
    combinedUserText.includes('devops') ||
    combinedUserText.includes('sre') ||
    combinedUserText.includes('ci/cd') ||
    combinedUserText.includes('kubernetes') ||
    combinedUserText.includes('terraform')
  ) {
    if (catLower.includes('devops') || titleLower.includes('devops')) {
      return true
    }
  }

  // 3. Full Stack / Web Development / Frontend / Backend
  if (
    combinedUserText.includes('full stack') ||
    combinedUserText.includes('fullstack') ||
    combinedUserText.includes('web dev') ||
    combinedUserText.includes('frontend') ||
    combinedUserText.includes('backend') ||
    combinedUserText.includes('software engineer') ||
    combinedUserText.includes('software developer') ||
    combinedUserText.includes('react') ||
    combinedUserText.includes('node')
  ) {
    if (catLower.includes('full stack') || titleLower.includes('full stack') || titleLower.includes('web')) {
      return true
    }
  }

  // 4. UI/UX Design
  if (
    combinedUserText.includes('design') ||
    combinedUserText.includes('ui/ux') ||
    combinedUserText.includes('ui ') ||
    combinedUserText.includes('ux ') ||
    combinedUserText.includes('figma') ||
    combinedUserText.includes('product designer')
  ) {
    if (catLower.includes('design') || catLower.includes('ui/ux') || titleLower.includes('design')) {
      return true
    }
  }

  // 5. Data Science / AI / ML
  if (
    combinedUserText.includes('data science') ||
    combinedUserText.includes('machine learning') ||
    combinedUserText.includes('deep learning') ||
    combinedUserText.includes('ai ') ||
    combinedUserText.includes('data analyst') ||
    combinedUserText.includes('data engineer')
  ) {
    if (catLower.includes('data') || titleLower.includes('data') || catLower.includes('ai') || titleLower.includes('machine learning')) {
      return true
    }
  }

  // 6. Cybersecurity
  if (
    combinedUserText.includes('cyber') ||
    combinedUserText.includes('security') ||
    combinedUserText.includes('penetration') ||
    combinedUserText.includes('ethical hack')
  ) {
    if (catLower.includes('cyber') || catLower.includes('security') || titleLower.includes('cybersecurity')) {
      return true
    }
  }

  // 7. Mobile Development
  if (
    combinedUserText.includes('mobile') ||
    combinedUserText.includes('android') ||
    combinedUserText.includes('ios') ||
    combinedUserText.includes('flutter') ||
    combinedUserText.includes('react native')
  ) {
    if (catLower.includes('mobile') || titleLower.includes('mobile')) {
      return true
    }
  }

  // 8. Direct matching with category
  if (catLower && userRoles.some((r) => r.toLowerCase().includes(catLower))) {
    return true
  }

  return false
}

const INSTITUTION_CARDS = [
  {
    id: 'umich-python',
    institution: 'University of Michigan',
    title: 'Python for Everybody Specialization',
    credentialType: 'Degree Track Foundation',
    thumbnail: '/images/courses/datascience-ai.jpg',
    slug: 'programming-for-everybody-python',
    rating: 4.8,
    reviews: '43.2k',
  },
  {
    id: 'google-analytics',
    institution: 'Google Career Certificates',
    title: 'Google Data Analytics Professional Certificate',
    credentialType: 'Professional Certificate',
    thumbnail: '/images/courses/datascience-ai.jpg',
    slug: 'google-data-analytics',
    rating: 4.8,
    reviews: '142k',
  },
  {
    id: 'ibm-ds',
    institution: 'IBM Career Academy',
    title: 'IBM Data Science & AI Professional Certificate',
    credentialType: 'Professional Certificate',
    thumbnail: '/images/courses/datascience-ai.jpg',
    slug: 'ibm-data-science',
    rating: 4.7,
    reviews: '69.4k',
  },
  {
    id: 'deeplearning-ml',
    institution: 'DeepLearning.AI',
    title: 'Machine Learning Specialization by Andrew Ng',
    credentialType: 'Specialization',
    thumbnail: '/images/courses/datascience-ai.jpg',
    slug: 'machine-learning-specialization',
    rating: 4.9,
    reviews: '19.8k',
  },
]

const TRENDING_SKILLS_PILLS = [
  'All Skills',
  'AI Literacy',
  'Responsible AI',
  'Generative AI',
  'Artificial Intelligence',
  'Prompt Engineering',
  'Cloud Architecture',
  'Full Stack Next.js',
  'System Design',
  'Docker & Kubernetes',
  'PostgreSQL',
]

const EXPLORE_CATEGORIES = [
  { name: 'All Categories', icon: Sparkle },
  { name: 'Full Stack', icon: Code },
  { name: 'Data Science & AI', icon: ChartLine },
  { name: 'Cloud Computing', icon: Lightning },
  { name: 'DevOps', icon: Cpu },
  { name: 'UI/UX Design', icon: Palette },
  { name: 'Cybersecurity', icon: ShieldCheck },
  { name: 'Mobile Development', icon: Desktop },
]




// ─── 3. Explore Domains Blue Shelf (Image 3) ──────────────────────────────────
function ExploreDomainsBlueShelf({
  targetRoles = [],
  primaryRole = '',
  userSkills = [],
  courses = [],
}: {
  targetRoles?: string[]
  primaryRole?: string
  userSkills?: string[]
  courses?: Course[]
}) {
  // Deterministic initial list to prevent SSR hydration flicker
  const initialCards = useMemo(() => {
    const filtered = DOMAIN_CARDS.filter((card) => !isUserDomainCard(card, targetRoles, userSkills))
    return (filtered.length >= 2 ? filtered : DOMAIN_CARDS).slice(0, 4)
  }, [targetRoles, userSkills])

  const [displayedDomainCards, setDisplayedDomainCards] = useState<typeof DOMAIN_CARDS>(initialCards)

  // On page load or refresh, dynamically rotate across live courses in other domains
  useEffect(() => {
    // 1. Filter out courses belonging to user's profession
    const otherCourses = (courses || []).filter((c) => {
      const dummyCard = {
        id: String(c.id),
        title: c.title,
        partner: c.partner || 'CareerCatch',
        thumbnail: c.thumbnail || '/images/courses/fullstack-web.jpg',
        category: c.category || 'General',
        type: c.certificateType || 'Professional Certificate',
        badge: c.level === 'Advanced' ? 'Advanced' : 'Trending',
        badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
        slug: c.slug || String(c.id),
        price: c.price || 4999,
        originalPrice: c.originalPrice || (c.price ? Math.round(c.price * 1.8) : 9999),
      }
      return !isUserDomainCard(dummyCard, targetRoles, userSkills)
    })

    if (otherCourses.length >= 2) {
      // Group by category to pick diverse domains
      const byCat: Record<string, Course[]> = {}
      for (const c of otherCourses) {
        const cat = c.category || 'General'
        if (!byCat[cat]) byCat[cat] = []
        byCat[cat].push(c)
      }

      // Pick 1 random course from each available category
      const catKeys = Object.keys(byCat).sort(() => 0.5 - Math.random())
      const chosen: typeof DOMAIN_CARDS = []
      const pickedCourseIds = new Set<string>()

      for (const cat of catKeys) {
        const catList = byCat[cat]
        const randomCourse = catList[Math.floor(Math.random() * catList.length)]
        if (randomCourse) {
          pickedCourseIds.add(String(randomCourse.id))
          chosen.push({
            id: String(randomCourse.id),
            title: randomCourse.title,
            partner: randomCourse.partner || 'CareerCatch',
            thumbnail: randomCourse.thumbnail || '/images/courses/fullstack-web.jpg',
            category: randomCourse.category || cat,
            type: randomCourse.certificateType || 'Professional Certificate',
            badge: randomCourse.level === 'Advanced' ? 'Advanced track' : 'Trending',
            badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
            slug: randomCourse.slug || String(randomCourse.id),
            price: randomCourse.price || 4999,
            originalPrice: randomCourse.originalPrice || (randomCourse.price ? Math.round(randomCourse.price * 1.8) : 9999),
          })
        }
        if (chosen.length >= 4) break
      }

      // If fewer than 4 categories exist, fill up with remaining non-user courses randomly
      if (chosen.length < 4) {
        const pool = otherCourses
          .filter((c) => !pickedCourseIds.has(String(c.id)))
          .sort(() => 0.5 - Math.random())

        for (const c of pool) {
          chosen.push({
            id: String(c.id),
            title: c.title,
            partner: c.partner || 'CareerCatch',
            thumbnail: c.thumbnail || '/images/courses/fullstack-web.jpg',
            category: c.category || 'General',
            type: c.certificateType || 'Professional Certificate',
            badge: 'Bestseller',
            badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
            slug: c.slug || String(c.id),
            price: c.price || 4999,
            originalPrice: c.originalPrice || (c.price ? Math.round(c.price * 1.8) : 9999),
          })
          if (chosen.length >= 4) break
        }
      }

      if (chosen.length >= 2) {
        setDisplayedDomainCards(chosen)
        return
      }
    }

    // Fallback: shuffle DOMAIN_CARDS on each refresh
    const randomizedCards = DOMAIN_CARDS
      .filter((card) => !isUserDomainCard(card, targetRoles, userSkills))
      .sort(() => 0.5 - Math.random())
      .slice(0, 4)

    if (randomizedCards.length > 0) {
      setDisplayedDomainCards(randomizedCards)
    }
  }, [courses, targetRoles, userSkills])

  return (
    <div className="rounded-3xl bg-[#0056D2] text-white p-6 sm:p-8 shadow-md">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left text column */}
        <div className="lg:col-span-4 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/25 text-white text-[11px] font-bold">
            <Compass size={13} weight="bold" />
            <span>Cross-Domain Learning</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-extrabold font-['Plus_Jakarta_Sans'] tracking-tight leading-tight">
            Explore Other Career Domains
          </h3>

          <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
            {primaryRole
              ? `Expand your technical versatility beyond ${primaryRole}. Discover accredited programs across complementary disciplines in tech.`
              : 'Expand your technical versatility beyond a single specialty. Discover accredited certificate programs across high-growth domains in tech.'}
          </p>

          <div className="pt-2">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0056D2] hover:bg-blue-50 font-bold text-xs sm:text-sm transition-all shadow-xs cursor-pointer active:scale-98"
            >
              <span>Explore All Domains</span>
              <ArrowRight size={14} weight="bold" />
            </Link>
          </div>
        </div>

        {/* Right cards grid */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {displayedDomainCards.map((card) => (
            <Link
              key={card.id}
              href={`/courses/${card.slug}`}
              className="bg-white rounded-2xl p-3.5 text-slate-900 border border-white/30 hover:border-blue-200 hover:shadow-lg transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="aspect-16/10 rounded-xl overflow-hidden bg-slate-100 relative">
                  <img
                    src={card.thumbnail}
                    alt={card.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
                    {card.category}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#0056D2] transition-colors line-clamp-2 leading-snug">
                    {card.title}
                  </h4>
                </div>
              </div>

              <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0056D2] group-hover:underline flex items-center gap-1">
                  Explore <ArrowRight size={12} weight="bold" />
                </span>
                <div className="text-right">
                  {card.originalPrice && card.originalPrice > card.price && (
                    <span className="text-[10px] text-slate-400 line-through block font-medium leading-none">
                      ₹{card.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-xs font-extrabold text-slate-900">
                    ₹{card.price.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── 4. Trending Skills & Personalized Specializations (Image 5) ──────────────
function TrendingSkillsAndSpecializations({
  courses,
}: {
  courses: Course[]
}) {
  const [activeTrendingSkill, setActiveTrendingSkill] = useState<string>('All Skills')

  const specializations = useMemo(() => {
    if (activeTrendingSkill === 'All Skills') {
      return courses.slice(0, 4)
    }
    const matched = courses
      .map((course) => ({ course, score: getCourseSkillScore(course, activeTrendingSkill) }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((s) => s.course)

    return matched.length > 0 ? matched.slice(0, 4) : courses.slice(0, 4)
  }, [courses, activeTrendingSkill])

  return (
    <div className="space-y-4">
      {/* 1. Header Row */}
      <div className="pb-2 border-b border-blue-100">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] tracking-tight">
            Trending Skills &amp; Specializations
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {activeTrendingSkill === 'All Skills'
              ? 'Multi-course sequences designed to help you master high-growth technical skills'
              : `Showing specializations matching: ${activeTrendingSkill}`}
          </p>
        </div>
      </div>

      {/* 2. Trending Skills Filter Pills Row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
        {TRENDING_SKILLS_PILLS.map((skill) => {
          const isSelected = activeTrendingSkill === skill
          return (
            <button
              key={skill}
              type="button"
              onClick={() => setActiveTrendingSkill(skill)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${isSelected
                ? 'bg-[#0056D2] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                }`}
            >
              {skill}
            </button>
          )
        })}
      </div>

      {/* 3. Specialization Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {specializations.map((course) => {
          return (
            <Link
              key={course.id}
              href={`/courses/${course.slug || course.id}`}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-lg hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden group cursor-pointer"
            >
              <div>
                <div className="aspect-16/10 bg-slate-100 block overflow-hidden relative">
                  <img
                    src={course.thumbnail || '/images/courses/fullstack-web.jpg'}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>

                <div className="p-4 space-y-2">
                  <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
                    {course.category}
                  </span>

                  <h4 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#0056D2] transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
                    {course.title}
                  </h4>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{course.duration || '48 Hours'}</span>
                    <span>•</span>
                    <span className="capitalize">{course.level || 'Beginner'}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  ₹{course.price?.toLocaleString('en-IN') || '4,999'}
                </span>
                <span className="text-xs font-bold text-[#0056D2] group-hover:underline flex items-center gap-1">
                  <span>Explore</span>
                  <ArrowRight size={12} weight="bold" />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Button below specializations */}
      <div className="pt-2 text-center flex justify-center">
        <Link
          href="/courses"
          className="px-6 py-2.5 rounded-xl border border-blue-600 text-[#0056D2] hover:bg-blue-50 font-bold text-xs sm:text-sm transition-all shadow-2xs flex items-center gap-2 cursor-pointer"
        >
          <span>View All Courses &amp; Specializations (12+)</span>
          <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </div>
  )
}

// ─── 5. Industry Credentials & Categories (Image 4) ───────────────────────────
function IndustryCredentialsAndCategories({ courses }: { courses: Course[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories')

  const displayedCards = useMemo(() => {
    if (selectedCategory === 'All Categories') {
      return INSTITUTION_CARDS
    }
    const filtered = courses.filter((c) => {
      const cat = (c.category || '').toLowerCase()
      const sel = selectedCategory.toLowerCase()
      return (
        cat.includes(sel) ||
        sel.includes(cat) ||
        (sel.includes('data science') && cat.includes('data')) ||
        (sel.includes('cloud') && cat.includes('cloud')) ||
        (sel.includes('devops') && (cat.includes('devops') || cat.includes('cloud')))
      )
    })
    if (filtered.length > 0) {
      return filtered.slice(0, 4).map((c) => ({
        id: String(c.id),
        institution: c.partner || 'CareerCatch Academy',
        title: c.title,
        credentialType: c.certificateType || 'Professional Certificate',
        thumbnail: c.thumbnail || '/images/courses/fullstack-web.jpg',
        slug: c.slug || String(c.id),
        rating: c.rating || 4.8,
        reviews: `${c.reviews || 120}+`,
      }))
    }
    return INSTITUTION_CARDS
  }, [courses, selectedCategory])

  return (
    <div className="space-y-6">
      {/* Explore Categories Header (Bigger text with subtitle below) */}
      <div className="pb-2 border-b border-blue-100">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] tracking-tight">
            Explore Categories
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Top academic and enterprise certifications designed for career transformation
          </p>
        </div>
      </div>

      {/* Available Categories as added in DB */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {EXPLORE_CATEGORIES.map((cat) => {
          const IconComp = cat.icon
          const isSelected = selectedCategory === cat.name
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${isSelected
                ? 'bg-[#0056D2] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                }`}
            >
              <IconComp size={14} weight="bold" />
              <span>{cat.name}</span>
            </button>
          )
        })}
      </div>

      {/* Institution / Category Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {displayedCards.map((inst) => (
          <Link
            key={inst.id}
            href={`/courses/${inst.slug}`}
            className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-lg hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden group cursor-pointer"
          >
            <div>
              <div className="aspect-16/10 bg-slate-100 block overflow-hidden relative">
                <img
                  src={inst.thumbnail}
                  alt={inst.title}
                  className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                  loading="lazy"
                />
              </div>

              <div className="p-4 space-y-2">
                <span className="text-[11px] font-bold text-blue-700 block">
                  {inst.institution}
                </span>

                <h4 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#0056D2] transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
                  {inst.title}
                </h4>

                <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                  <span className="flex items-center gap-0.5 text-amber-600 font-bold">
                    <Star size={11} weight="fill" />
                    <span>{inst.rating}</span>
                  </span>
                  <span>•</span>
                  <span>{inst.reviews} reviews</span>
                </div>
              </div>
            </div>

            <div className="p-4 pt-2.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500">
                Accredited Track
              </span>
              <span className="text-xs font-bold text-[#0056D2] group-hover:underline flex items-center gap-1">
                <span>View Program</span>
                <ArrowRight size={12} weight="bold" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Button below */}
      <div className="pt-2 text-center flex justify-center">
        <Link
          href="/courses"
          className="px-6 py-2.5 rounded-xl border border-blue-600 text-[#0056D2] hover:bg-blue-50 font-bold text-xs sm:text-sm transition-all shadow-2xs flex items-center gap-2 cursor-pointer"
        >
          <span>View All Courses in Categories (12+)</span>
          <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </div>
  )
}

// ─── Main StudentHomeFeed Component ───────────────────────────────────────────
export function StudentHomeFeed() {
  const router = useRouter()
  const { user } = useStudentAuth()
  const [courses, setCourses] = useState<Course[]>(COURSES)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [enrolledOngoing, setEnrolledOngoing] = useState<EnrolledCourseItem[]>([])
  const [upcomingClasses, setUpcomingClasses] = useState<UpcomingClassItem[]>([])
  const [activeSkillTag, setActiveSkillTag] = useState<string>('All Skills')

  useEffect(() => {
    let active = true
    async function loadData() {
      try {
        const [cData, pData, enrolledData, uClasses] = await Promise.all([
          apiService.getCourses().catch(() => COURSES),
          apiService.getStudentProfile().catch(() => null),
          apiService.getStudentCourses().catch(() => ({ ongoing: [] })),
          apiService.getUpcomingClasses().catch(() => []),
        ])
        if (active) {
          if (cData && cData.length > 0) setCourses(cData)
          if (pData) setProfile(pData)
          if (enrolledData?.ongoing) setEnrolledOngoing(enrolledData.ongoing as unknown as EnrolledCourseItem[])
          setUpcomingClasses(uClasses)
        }
      } catch (err) {
        console.error('Failed to load student home feed data:', err)
      }
    }
    loadData()
    return () => {
      active = false
    }
  }, [user, router])

  // Reset active skill tag whenever profile changes
  useEffect(() => {
    setActiveSkillTag('All Skills')
  }, [profile])

  // Extract planned/target role (deduplicated)
  const targetRoles = Array.from(
    new Set(
      [
        ...(profile?.desiredRoles || []),
        profile?.interestedCourse,
        profile?.currentRole,
      ]
        .map((r) => (r || '').trim())
        .filter(Boolean)
    )
  )
  const primaryRole = targetRoles[0] || ''

  // User target skills from onboarding answers
  const userSkills = (profile?.skills || []).map((s) => s.trim()).filter(Boolean)
  const hasUserSkills = userSkills.length > 0

  // 1. Target Role Recommendation
  const roleRecommendation = computeRoleRecommendations(courses, profile)

  // 2. Target Skills Recommendation
  const skillFilterTags = hasUserSkills
    ? ['All Skills', ...userSkills]
    : ['All Skills', 'React & Next.js', 'Python', 'AWS Cloud', 'Docker & DevOps', 'UI/UX Design']

  const allSkillScoredCourses = useMemo(() => {
    if (hasUserSkills) {
      const scored = courses.map((course) => {
        let totalScore = 0
        for (const skill of userSkills) {
          totalScore += getCourseSkillScore(course, skill)
        }
        return { course, score: totalScore }
      })
      const filtered = scored
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((s) => s.course)

      return filtered.length > 0 ? filtered : courses
    } else {
      const inDemandKeywords = ['react', 'next.js', 'python', 'aws', 'docker', 'machine learning', 'figma']
      return courses.filter((c) => {
        const title = (c.title || '').toLowerCase()
        const skills = (c.skills || []).map((s) => s.toLowerCase())
        return inDemandKeywords.some((kw) => title.includes(kw) || skills.some((s) => s.includes(kw)))
      })
    }
  }, [courses, hasUserSkills, userSkills])

  const displayedSkillCourses = useMemo(() => {
    if (activeSkillTag === 'All Skills') {
      return allSkillScoredCourses
    }
    const matched = courses
      .map((course) => ({ course, score: getCourseSkillScore(course, activeSkillTag) }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((s) => s.course)

    return matched.length > 0 ? matched : allSkillScoredCourses
  }, [courses, activeSkillTag, allSkillScoredCourses])

  const skillsRowTitle = hasUserSkills
    ? 'Courses for Your Target Skills'
    : 'Trending In-Demand Skills in Tech'

  const skillsRowSubtitle = hasUserSkills
    ? activeSkillTag === 'All Skills'
      ? 'Programs tailored to strengthen and advance your selected technical skills'
      : `Showing courses teaching: ${activeSkillTag}`
    : 'Top hiring vacancies actively seeking talent in React, Next.js, Python, AWS Cloud & Docker'


  return (
    <div className="bg-white min-h-screen font-['Inter']">
      {/* ─── Hero Welcome Banner (Solid Brand Blue) ─────────────────────────── */}
      <section className="bg-[#0056D2] text-white py-8 sm:py-10 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-['Plus_Jakarta_Sans'] tracking-tight">
              Welcome back, {user?.name?.split(' ')[0] || 'Learner'}
            </h1>
            {primaryRole ? (
              <div className="text-xs sm:text-sm text-blue-100 mt-2.5 flex items-center gap-1.5 flex-wrap">
                <span>Courses tailored to your career goal:</span>
                <Link
                  href="/onboarding"
                  className="group inline-flex items-center gap-1 text-white hover:text-blue-100 transition-colors cursor-pointer"
                  title="Edit career goal"
                >
                  <span className="font-bold underline underline-offset-4 decoration-white/70 group-hover:decoration-white">
                    {primaryRole}
                  </span>
                  <PencilSimple size={13} weight="bold" className="text-white/80 group-hover:text-white transition-opacity ml-0.5" />
                </Link>
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-blue-100 mt-2.5 flex items-center gap-1.5 flex-wrap">
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-1 text-white underline underline-offset-4 hover:text-blue-100 transition-colors cursor-pointer font-medium"
                  title="Edit career goals & skills"
                >
                  <PencilSimple size={13} weight="bold" />
                  <span>Edit career goals &amp; skills</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        {/* ─── Udemy-Style: "Let's Start Learning" Row (If enrolled in courses) ─── */}
        {enrolledOngoing.length > 0 && (
          <div className="p-6 rounded-3xl bg-white border border-blue-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0056D2] flex items-center justify-center font-bold">
                  <PlayCircle size={18} weight="fill" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                    Let&apos;s start learning
                  </h3>
                  <p className="text-xs text-slate-500">Pick up right where you left off</p>
                </div>
              </div>

              <Link
                href="/my-learning"
                className="text-xs font-bold text-[#0056D2] hover:underline flex items-center gap-1"
              >
                <span>My learning ({enrolledOngoing.length})</span>
                <ArrowRight size={13} weight="bold" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrolledOngoing.slice(0, 2).map((item) => {
                const courseThumb =
                  item.course.thumbnail ||
                  courses.find((c) => c.id === item.course.id || c.slug === item.course.slug)?.thumbnail

                return (
                  <Link
                    key={item.id}
                    href={`/courses/${item.course.slug}/learn`}
                    className="group flex bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all rounded-xl overflow-hidden h-[132px] sm:h-[144px]"
                  >
                    {/* Left Thumbnail with Centered Play Button */}
                    <div className="w-[136px] sm:w-[164px] shrink-0 relative bg-slate-800 overflow-hidden">
                      {courseThumb ? (
                        <img
                          src={courseThumb}
                          alt={item.course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-85"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-900" />
                      )}
                      <div className="absolute inset-0 bg-slate-900/30 flex items-center justify-center">
                        <div className="w-11 h-11 rounded-full bg-white/95 text-slate-900 shadow-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Play size={18} weight="fill" className="ml-0.5" />
                        </div>
                      </div>
                    </div>

                    {/* Right Course Content */}
                    <div className="flex-1 min-w-0 p-3.5 sm:p-4 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                          {item.course.category}
                        </p>
                        <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-[#0056D2] transition-colors line-clamp-2 leading-snug mt-1">
                          {item.course.title}
                        </h4>
                      </div>

                      <div className="text-[11px] sm:text-xs font-medium text-slate-500 flex items-center gap-1.5 truncate">
                        <span>{item.batch?.name || item.course.instructor}</span>
                        <span>•</span>
                        <span>
                          {item.recordedCount !== undefined
                            ? `${item.recordedCount} Recorded · ${item.upcomingCount ?? 0} Live`
                            : item.course.duration}
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>

            {upcomingClasses.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Next Scheduled Live Sessions
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {upcomingClasses.slice(0, 2).map((cls) => (
                    <Link
                      key={cls.id}
                      href={`/courses/${cls.course.slug}/learn?session=${cls.id}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-blue-50/60 border border-blue-100 hover:border-blue-300 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{cls.title}</p>
                        <p className="text-[11px] text-slate-600 truncate">
                          {cls.course.title}
                          {cls.scheduledAt
                            ? ` · ${new Date(cls.scheduledAt).toLocaleString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                              })}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-[#0056D2] shrink-0">Live Room →</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── 1. Primary Recommendation Spotlight (Target Role Focus) ───────── */}
        <HorizontalCoursesRow
          title={roleRecommendation.title}
          subtitle={roleRecommendation.subtitle}
          courses={roleRecommendation.courses}
          profileSkills={userSkills}
        />

        {/* ─── 2. Relevant Skills Spotlight (Target Skills Focus) ────────────── */}
        <HorizontalCoursesRow
          title={skillsRowTitle}
          subtitle={skillsRowSubtitle}
          courses={displayedSkillCourses}
          skillFilterTags={skillFilterTags}
          activeSkillTag={activeSkillTag}
          onSelectSkillTag={(tag) => setActiveSkillTag(tag)}
          profileSkills={userSkills}
        />




        {/* ─── 4. Explore Other Career Domains Blue Shelf (Image 3) ────────────── */}
        <ExploreDomainsBlueShelf
          targetRoles={targetRoles}
          primaryRole={primaryRole}
          userSkills={userSkills}
          courses={courses}
        />

        {/* ─── 6. Trending Skills & Personalized Specializations (Image 5) ──────── */}
        <TrendingSkillsAndSpecializations courses={courses} />

        {/* ─── 7. Explore Categories & Industry Credentials (Image 4) ──────────── */}
        <IndustryCredentialsAndCategories courses={courses} />

        {/* ─── 8. Solid Blue CTA Banner ────────────────────────────────────────── */}
        <div className="pt-2">
          <div className="p-6 sm:p-8 rounded-3xl bg-[#0056D2] text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
            <div className="space-y-1.5 text-center sm:text-left">
              <h3 className="text-xl sm:text-2xl font-extrabold font-['Plus_Jakarta_Sans'] tracking-tight">
                Looking for another specialization or course?
              </h3>
              <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
                Explore our full curriculum catalog across web engineering, data intelligence, cloud architecture, and product design with senior faculty mentors.
              </p>
            </div>
            <Link
              href="/courses"
              className="px-6 py-3 rounded-xl bg-white text-[#0056D2] hover:bg-blue-50 font-extrabold text-xs sm:text-sm transition-all shadow-md shrink-0 flex items-center gap-2 cursor-pointer"
            >
              <span>View All Courses (12+)</span>
              <ArrowRight size={16} weight="bold" />
            </Link>
          </div>
        </div>
      </div>

    </div>
  )
}
