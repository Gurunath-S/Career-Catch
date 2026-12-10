"use client"

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkle } from '@phosphor-icons/react'
import { PROJECTS } from '@/lib/constants'

interface ProjectDomainMeta {
  domain: string
  summary: string
  href: string
  ctaLabel: string
}

const PROJECT_DOMAIN_META: Record<string, ProjectDomainMeta> = {
  'E-Commerce Platform': {
    domain: 'Full Stack',
    summary:
      'Build an end-to-end storefront with product search, cart state, checkout flows, and order management APIs.',
    href: '/courses?category=Full+Stack',
    ctaLabel: 'Explore Full Stack',
  },
  'Data Analytics Dashboard': {
    domain: 'Data Science',
    summary:
      'Transform raw business datasets into interactive visual insights, KPIs, and automated reporting pipelines.',
    href: '/courses?category=Data+Science',
    ctaLabel: 'Explore Data Science',
  },
  'Mobile Banking App': {
    domain: 'Mobile Development',
    summary:
      'Design and ship a cross-platform mobile experience with real-time transaction feeds and secure auth flows.',
    href: '/courses',
    ctaLabel: 'Explore Programs',
  },
  'ML Recommendation Engine': {
    domain: 'AI & Machine Learning',
    summary:
      'Train and serve personalized ranking models using collaborative filtering and real-world user signals.',
    href: '/courses?category=Data+Science',
    ctaLabel: 'Explore AI & ML',
  },
  'DevOps CI/CD Pipeline': {
    domain: 'DevOps & Cloud',
    summary:
      'Automate containerized builds, testing gates, and zero-downtime cloud deployments with infrastructure as code.',
    href: '/courses?category=DevOps',
    ctaLabel: 'Explore DevOps & Cloud',
  },
  'Developer Portfolio Builder': {
    domain: 'Frontend Engineering',
    summary:
      'Craft a fast, responsive Next.js web application with reusable UI components and clean typography.',
    href: '/courses?category=Full+Stack',
    ctaLabel: 'Explore Web Tracks',
  },
}

const DEFAULT_DOMAIN_META: ProjectDomainMeta = {
  domain: 'Tech Track',
  summary: 'Apply core concepts to a real-world capstone project tailored to this track.',
  href: '/courses',
  ctaLabel: 'Explore Domain',
}

export default function HandsOnProjects() {
  const prefersReduced = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)

  const total = PROJECTS.length
  const activeProject = PROJECTS[activeIndex] ?? PROJECTS[0]
  const activeMeta = PROJECT_DOMAIN_META[activeProject.name ?? ''] ?? DEFAULT_DOMAIN_META

  const handlePrev = () => setActiveIndex((prev) => (prev - 1 + total) % total)
  const handleNext = () => setActiveIndex((prev) => (prev + 1) % total)

  return (
    <section id="projects" className="py-20 md:py-28 bg-[#F8FAFC] text-slate-800 relative">
      <div className="container">
        {/* Header + Carousel Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold tracking-widest uppercase mb-3">
              <Sparkle size={14} weight="fill" />
              <span>Real Work</span>
            </div>
            <h2 className="font-['Plus_Jakarta_Sans'] text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
              Projects That Go in Your Portfolio
            </h2>
            <p className="mt-4 font-['Inter'] text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl">
              Each learning track includes domain-specific capstone projects—from full-stack web apps to data pipelines and cloud deployments.
            </p>
          </div> 

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous project"
              className="w-10 h-10 rounded-full border border-slate-300 bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft size={17} weight="bold" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next project"
              className="w-10 h-10 rounded-full border border-slate-300 bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight size={17} weight="bold" />
            </button>
          </div>
        </div>

        {/* Horizontal Domain Selector Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-slate-200/90 no-scrollbar">
          {PROJECTS.map((project, idx) => {
            const meta = PROJECT_DOMAIN_META[project.name ?? ''] ?? DEFAULT_DOMAIN_META
            const isActive = idx === activeIndex
            return (
              <button
                key={project.name}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'bg-[#0056D2] text-white shadow-sm shadow-[#0056D2]/25'
                    : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <span className={`tabular-nums text-[11px] ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{meta.domain}</span>
              </button>
            )
          })}
        </div>

        {/* Clean Two-Column Spotlight (Image + Info Matched to 16:10) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Project Visual */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full rounded-3xl overflow-hidden bg-slate-200 shadow-[0_20px_50px_rgba(15,23,42,0.12)]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeProject.name}
                  src={activeProject.img}
                  alt={activeProject.name}
                  initial={prefersReduced ? false : { opacity: 0, scale: 1.015 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>
            </div>
          </div>

          {/* Project & Domain Details */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProject.name}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="space-y-5"
              >
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-[#0056D2] border border-blue-200/80 uppercase tracking-wider">
                    {activeMeta.domain}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                  </span>
                </div>

                <h3 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
                  {activeProject.name}
                </h3>

                <p className="font-['Inter'] text-sm sm:text-base text-slate-600 leading-relaxed">
                  {activeMeta.summary}
                </p>

                <div className="pt-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Core Stack
                  </span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-medium text-slate-800">
                    {activeProject.tags.map((tag, idx) => (
                      <span key={tag} className="inline-flex items-center gap-3">
                        <span>{tag}</span>
                        {idx < activeProject.tags.length - 1 && (
                          <span className="text-slate-300" aria-hidden="true">
                            •
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3">
                  <Link
                    href={activeMeta.href}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold transition-colors shadow-sm shadow-[#0056D2]/20"
                  >
                    <span>{activeMeta.ctaLabel}</span>
                    <ArrowUpRight size={16} weight="bold" />
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
