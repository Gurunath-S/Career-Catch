'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import { CaretDown } from '@phosphor-icons/react'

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

const EXPLORE_ROLES_SECTION: ExploreSection = {
  title: 'Explore roles',
  items: [
    { label: 'Full Stack Developer', href: '/courses?category=Full+Stack' },
    { label: 'Frontend Engineer', href: '/courses?search=React' },
    { label: 'Backend Developer', href: '/courses?search=Node' },
    { label: 'Data Scientist', href: '/courses?category=Data+Science' },
    { label: 'Machine Learning Engineer', href: '/courses?search=Machine+Learning' },
    { label: 'UI / UX Designer', href: '/courses?category=UI%2FUX+Design' },
    { label: 'Cloud Architect', href: '/courses?category=Cloud+Computing' },
    { label: 'DevOps Engineer', href: '/courses?category=DevOps' },
  ],
  viewAllHref: '/courses',
  viewAllLabel: 'View all',
}

const EXPLORE_CATEGORIES_SECTION: ExploreSection = {
  title: 'Explore categories',
  items: [
    { label: 'Full Stack Web Development', href: '/courses?category=Full+Stack' },
    { label: 'Data Science & ML', href: '/courses?category=Data+Science' },
    { label: 'UI / UX Design', href: '/courses?category=UI%2FUX+Design' },
    { label: 'Cloud Computing (AWS)', href: '/courses?category=Cloud+Computing' },
    { label: 'DevOps & CI/CD', href: '/courses?category=DevOps' },
    { label: 'React & Node.js', href: '/courses?search=React' },
    { label: 'Python Programming', href: '/courses?search=Python' },
  ],
  viewAllHref: '/courses',
  viewAllLabel: 'View all',
}

const EXPLORE_COURSES_SECTION: ExploreSection = {
  title: 'Explore our courses',
  items: [
    { label: 'Full Stack Web Development', href: '/courses/full-stack-web-development' },
    { label: 'Data Science & Machine Learning', href: '/courses/data-science-machine-learning' },
    { label: 'UI/UX Design Masterclass', href: '/courses/uiux-design-masterclass' },
    { label: 'Cloud Computing with AWS', href: '/courses/cloud-computing-aws' },
    { label: 'React & Node.js Advanced', href: '/courses/react-node-advanced' },
    { label: 'DevOps & CI/CD Pipeline', href: '/courses/devops-cicd-pipeline' },
  ],
  viewAllHref: '/courses',
  viewAllLabel: 'View all',
}

const EXPLORE_SKILLS_SECTION: ExploreSection = {
  title: 'Explore trending skills',
  items: [
    { label: 'React & Next.js', href: '/courses?search=React' },
    { label: 'Python', href: '/courses?search=Python' },
    { label: 'Machine Learning', href: '/courses?search=Machine+Learning' },
    { label: 'AWS Cloud', href: '/courses?search=AWS' },
    { label: 'Node.js & REST APIs', href: '/courses?search=Node' },
    { label: 'Docker & CI/CD', href: '/courses?category=DevOps' },
    { label: 'Figma & Design Systems', href: '/courses?category=UI%2FUX+Design' },
    { label: 'PostgreSQL & Databases', href: '/courses?category=Full+Stack' },
  ],
  viewAllHref: '/courses',
  viewAllLabel: 'View all',
}

const MOBILE_SECTIONS: ExploreSection[] = [
  EXPLORE_ROLES_SECTION,
  EXPLORE_CATEGORIES_SECTION,
  EXPLORE_COURSES_SECTION,
  EXPLORE_SKILLS_SECTION,
]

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
  panelRef: React.RefObject<HTMLDivElement | null>
}

export function DesktopExploreMegaMenu({
  isOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
  panelRef,
}: DesktopExploreMegaMenuProps) {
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
              {/* Column 1: Roles */}
              <MenuSectionBlock section={EXPLORE_ROLES_SECTION} onNavigate={onClose} />

              {/* Column 2: Categories */}
              <MenuSectionBlock section={EXPLORE_CATEGORIES_SECTION} onNavigate={onClose} />

              {/* Column 3: CareerCatch Courses */}
              <MenuSectionBlock section={EXPLORE_COURSES_SECTION} onNavigate={onClose} />

              {/* Column 4: Trending Skills */}
              <MenuSectionBlock section={EXPLORE_SKILLS_SECTION} onNavigate={onClose} />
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

  return (
    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1.5">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block px-1">
        Explore CareerCatch
      </span>

      {MOBILE_SECTIONS.map((section) => {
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
