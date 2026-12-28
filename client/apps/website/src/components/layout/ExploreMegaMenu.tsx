'use client'

import { useState, useEffect, useMemo, type RefObject } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import { CaretDown } from '@phosphor-icons/react'
import { COURSES } from '@/lib/constants'
import { apiService } from '@/services/api'
import type { Course } from '@careercatch/shared-types'
import {
  deriveCategoriesFromCourses,
  deriveRolesFromCourses,
  deriveSkillsFromCourses,
} from '@/lib/exploreCatalog'

interface ExploreItem {
  label: string
  href: string
}

interface ExploreSection {
  title: string
  items: ExploreItem[]
  viewAllHref?: string
  viewAllLabel?: string
}

function useExploreSections(): ExploreSection[] {
  const [courses, setCourses] = useState<Course[]>(COURSES)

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

  return useMemo(() => {
    const activeRoles = deriveRolesFromCourses(courses).slice(0, 8)
    const activeCategories = deriveCategoriesFromCourses(courses).slice(0, 8)
    const activeSkills = deriveSkillsFromCourses(courses).slice(0, 8)
    const featuredCourses = courses
      .slice()
      .sort((a, b) => (b.reviews || 0) - (a.reviews || 0))
      .slice(0, 6)

    const rolesSection: ExploreSection = {
      title: 'Explore roles',
      items: activeRoles.map(({ role }) => ({
        label: role.label,
        href: `/courses?view=roles&role=${encodeURIComponent(role.label)}`,
      })),
      viewAllHref: '/courses?view=roles',
      viewAllLabel: 'View all',
    }

    const categoriesSection: ExploreSection = {
      title: 'Explore categories',
      items: activeCategories.map((cat) => ({
        label: cat.name,
        href: `/courses?view=categories&category=${encodeURIComponent(cat.name)}`,
      })),
      viewAllHref: '/courses?view=categories',
      viewAllLabel: 'View all',
    }

    const coursesSection: ExploreSection = {
      title: 'Explore our courses',
      items: featuredCourses.map((c) => ({
        label: c.title,
        href: `/courses/${c.slug || c.id}`,
      })),
      viewAllHref: '/courses',
      viewAllLabel: 'View all',
    }

    const skillsSection: ExploreSection = {
      title: 'Explore trending skills',
      items: activeSkills.map((skill) => ({
        label: skill.name,
        href: `/courses?view=skills&topic=${encodeURIComponent(skill.name)}`,
      })),
      viewAllHref: '/courses?view=skills',
      viewAllLabel: 'View all',
    }

    return [rolesSection, categoriesSection, coursesSection, skillsSection]
  }, [courses])
}

function MenuSectionBlock({
  section,
  onNavigate,
}: {
  section: ExploreSection
  onNavigate: () => void
}) {
  return (
    <div>
      <h3 className="text-[13px] font-bold text-slate-900 mb-2">{section.title}</h3>
      <ul className="space-y-1">
        {section.items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className="text-[13px] text-slate-700 hover:text-[#0056D2] hover:underline underline-offset-2 transition-colors inline-block leading-snug"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      {section.viewAllHref && (
        <Link
          href={section.viewAllHref}
          onClick={onNavigate}
          className="inline-block mt-2.5 text-[13px] font-medium text-slate-800 underline underline-offset-4 hover:text-[#0056D2] transition-colors"
        >
          {section.viewAllLabel || 'View all'}
        </Link>
      )}
    </div>
  )
}

interface DesktopExploreMegaMenuProps {
  isOpen: boolean
  onClose: () => void
  onMouseEnter: () => void
  onMouseLeave: () => void
  panelRef: RefObject<HTMLDivElement | null>
}

export function DesktopExploreMegaMenu({
  isOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
  panelRef,
}: DesktopExploreMegaMenuProps) {
  const sections = useExploreSections()

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={panelRef}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="hidden lg:block absolute inset-x-0 top-full bg-white border-t border-slate-100 border-b border-slate-200 shadow-[0_20px_45px_rgba(15,23,42,0.1)] z-50"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4">
            <div className="grid grid-cols-4 gap-8">
              {sections.map((section) => (
                <MenuSectionBlock
                  key={section.title}
                  section={section}
                  onNavigate={onClose}
                />
              ))}
            </div>

            {/* Bottom Helper Strip */}
            <div className="mt-5 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-700">
              <span>Not sure where to begin?</span>
              <Link
                href="/courses"
                onClick={onClose}
                className="underline underline-offset-4 font-medium text-slate-900 hover:text-[#0056D2] transition-colors"
              >
                Browse all courses
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function MobileExploreSection({ onNavigate }: { onNavigate: () => void }) {
  const [openSection, setOpenSection] = useState<string>('Explore categories')
  const sections = useExploreSections()

  return (
    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1.5">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block px-1">
        Explore CareerCatch
      </span>

      {sections.map((section) => {
        const isExpanded = openSection === section.title
        return (
          <div key={section.title} className="rounded-lg bg-white border border-slate-200/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenSection(isExpanded ? '' : section.title)}
              className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer"
              aria-expanded={isExpanded}
            >
              <span>{section.title}</span>
              <CaretDown
                size={13}
                weight="bold"
                className={`text-slate-400 transition-transform duration-150 ${
                  isExpanded ? 'rotate-180 text-[#0056D2]' : ''
                }`}
              />
            </button>

            {isExpanded && (
              <div className="px-3 pb-2 pt-1 border-t border-slate-100 grid grid-cols-1 gap-0.5">
                {section.items.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={onNavigate}
                    className="py-0.5 text-xs text-slate-700 hover:text-[#0056D2]"
                  >
                    {item.label}
                  </Link>
                ))}
                {section.viewAllHref && (
                  <Link
                    href={section.viewAllHref}
                    onClick={onNavigate}
                    className="pt-1 text-xs font-bold text-[#0056D2] hover:underline"
                  >
                    {section.viewAllLabel || 'View all'} →
                  </Link>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
