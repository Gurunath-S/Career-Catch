'use client'

import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  BookOpen,
  Code,
  MagnifyingGlass,
  RocketLaunch,
  CheckCircle,
  GitPullRequest,
  Star,
  Trophy,
  ArrowUpRight,
  Clock,
  Sparkle,
  ShieldCheck,
  Cpu,
} from '@phosphor-icons/react'
import { METHODOLOGY_STEPS } from '@/lib/constants'

const STEP_THEMES = [
  {
    accent: '#155EEF',
    badgeBg: '#EFF6FF',
    badgeBorder: '#BFDBFE',
    badgeText: '#1E40AF',
    label: 'Phase 01 • Foundation',
  },
  {
    accent: '#7C3AED',
    badgeBg: '#F5F3FF',
    badgeBorder: '#DDD6FE',
    badgeText: '#6D28D9',
    label: 'Phase 02 • Execution',
  },
  {
    accent: '#059669',
    badgeBg: '#ECFDF5',
    badgeBorder: '#A7F3D0',
    badgeText: '#047857',
    label: 'Phase 03 • Quality',
  },
  {
    accent: '#D97706',
    badgeBg: '#FFFBEB',
    badgeBorder: '#FDE68A',
    badgeText: '#B45309',
    label: 'Phase 04 • Outcome',
  },
]

const STEP_FOCUS_TAGS: [string, string][] = [
  ['Industry Curriculum', 'Self-Paced HD Modules'],
  ['Production Git Repositories', 'System Design Architecture'],
  ['Senior Engineer Rubrics', 'Architecture Best Practices'],
  ['Direct Hiring Pipeline', 'Offer Negotiation'],
]

const ICON_MAP = {
  BookOpen,
  Code,
  MagnifyingGlass,
  RocketLaunch,
}

function StepPreviewPanel({
  stepIndex,
  prefersReduced,
}: {
  stepIndex: number
  prefersReduced: boolean | null
}) {
  if (stepIndex === 0) {
    return (
      <div className="flex flex-col gap-3.5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              {!prefersReduced && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
              )}
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#155EEF]" />
            </span>
            <span className="text-xs font-bold text-slate-800 tracking-wide uppercase">
              Curriculum • Active Track
            </span>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
            Week 3 of 16
          </span>
        </div>

        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Current Module
          </p>
          <h4 className="text-base font-bold text-slate-900 flex items-center justify-between gap-2">
            <span>Distributed Systems &amp; High-Scale APIs</span>
            <ArrowUpRight size={16} className="text-slate-400 shrink-0" />
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Taught by Staff Engineer @ Uber &amp; ex-Amazon Lead
          </p>
        </div>

        <div className="space-y-2 mt-1">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <CheckCircle size={15} weight="fill" className="text-emerald-600 shrink-0" />
              <span>Foundations &amp; Concurrency Models</span>
            </div>
            <span className="text-emerald-700 text-[11px] font-mono font-semibold">Completed</span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/80 border border-blue-200 text-xs">
            <div className="flex items-center gap-2 text-blue-950 font-semibold">
              <Clock size={15} weight="bold" className="text-[#155EEF] shrink-0" />
              <span>Redis Caching &amp; Latency Optimization</span>
            </div>
            <span className="text-[#155EEF] text-[11px] font-mono font-bold">In Progress</span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <div className="flex items-center gap-2 text-slate-600 font-medium">
              <Cpu size={15} className="text-slate-400 shrink-0" />
              <span>Kafka Event Streams &amp; Resilience</span>
            </div>
            <span className="text-slate-400 text-[11px] font-mono">Up Next</span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Curriculum Progress</span>
            <span className="font-bold text-[#155EEF] tabular-nums">76% Completed</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <motion.div
              initial={prefersReduced ? { width: '76%' } : { width: 0 }}
              animate={{ width: '76%' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-[#155EEF] to-blue-400"
            />
          </div>
        </div>
      </div>
    )
  }

  if (stepIndex === 1) {
    return (
      <div className="flex flex-col gap-3.5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <GitPullRequest size={17} weight="bold" className="text-violet-600" />
            <span className="text-xs font-mono font-bold text-slate-800">
              PR #42 • careercatch-labs
            </span>
          </div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
            Merged to Main
          </span>
        </div>

        <div>
          <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
            feat(cache): Multi-tier Redis caching layer with stale-while-revalidate
          </h4>
          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1.5 font-mono">
            <span className="text-emerald-700 font-bold">+1,420</span>
            <span className="text-rose-600 font-bold">-185</span>
            <span>• 18 files changed</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['TypeScript', 'PostgreSQL 16', 'Docker', 'Redis 7.2', 'Jest CI'].map((tag) => (
            <span
              key={tag}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-violet-50/70 border border-violet-200/80 text-xs space-y-2">
          <div className="flex items-center justify-between text-violet-950 font-semibold">
            <span>Automated CI Quality Gate</span>
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle size={14} weight="fill" /> All Checks Passing
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-violet-800">
            <span>Unit &amp; Integration Coverage</span>
            <span className="font-mono font-bold tabular-nums">94.8%</span>
          </div>
          <div className="h-1.5 rounded-full bg-violet-200/70 overflow-hidden">
            <motion.div
              initial={prefersReduced ? { width: '94.8%' } : { width: 0 }}
              animate={{ width: '94.8%' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-violet-600"
            />
          </div>
        </div>
      </div>
    )
  }

  if (stepIndex === 2) {
    return (
      <div className="flex flex-col gap-3.5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} weight="fill" className="text-emerald-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Architecture Scorecard
            </span>
          </div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Top Tier (9.4 / 10)
          </span>
        </div>

        <div className="space-y-3">
          {[
            { metric: 'Code Modularity & Clean Patterns', score: 9.6, pct: 96 },
            { metric: 'Database Schema & Query Efficiency', score: 9.2, pct: 92 },
            { metric: 'Security & Auth Sanitization', score: 9.5, pct: 95 },
            { metric: 'Test Coverage & Error Boundaries', score: 9.3, pct: 93 },
          ].map((m, idx) => (
            <div key={m.metric}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">{m.metric}</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{m.score}/10</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <motion.div
                  initial={prefersReduced ? { width: `${m.pct}%` } : { width: 0 }}
                  animate={{ width: `${m.pct}%` }}
                  transition={{
                    duration: 0.65,
                    delay: prefersReduced ? 0 : idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="h-full rounded-full bg-emerald-500"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="flex items-center gap-2 mb-1 text-slate-900 font-bold">
            <Star size={14} weight="fill" className="text-amber-500" />
            <span>Production Readiness Benchmark</span>
          </div>
          <p className="text-slate-600 italic leading-relaxed text-[11px]">
            &ldquo;Clean separation of concerns, parameterized queries, and resilient error boundaries matching SDE-2 production standards.&rdquo;
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3.5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Trophy size={18} weight="fill" className="text-amber-500" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Placement Pipeline
          </span>
        </div>
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
          Offers Active
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70">
          <span className="text-xl font-extrabold text-amber-700 block leading-tight">₹14.5 LPA</span>
          <span className="text-[10px] text-slate-600 font-semibold uppercase mt-0.5 block">
            Average Offer
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-xl font-extrabold text-slate-900 block leading-tight">200+</span>
          <span className="text-[10px] text-slate-600 font-semibold uppercase mt-0.5 block">
            Hiring Partners
          </span>
        </div>
      </div>

      <div className="space-y-2 mt-0.5">
        {[
          { name: 'CRED', role: 'Full Stack Engineer', status: 'Offer Received' },
          { name: 'PhonePe', role: 'Backend SDE', status: 'Final Round' },
          { name: 'Groww', role: 'Frontend Architect', status: 'Shortlisted' },
        ].map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs"
          >
            <div>
              <span className="font-bold text-slate-900 block leading-tight">{item.name}</span>
              <span className="text-[11px] text-slate-500">{item.role}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200">
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function LearningMethodology() {
  const prefersReduced = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const stepRefs = useRef<(HTMLDivElement | null)[]>([])

  // Update active step smoothly based on which phase is closest to viewport focus while scrolling
  useEffect(() => {
    let ticking = false

    const updateActiveStep = () => {
      const targetY = window.innerHeight * 0.44
      let closestIdx = 0
      let closestDistance = Number.POSITIVE_INFINITY

      stepRefs.current.forEach((el, idx) => {
        if (!el) return
        const rect = el.getBoundingClientRect()
        const centerY = rect.top + rect.height / 2
        const distance = Math.abs(centerY - targetY)
        if (distance < closestDistance) {
          closestDistance = distance
          closestIdx = idx
        }
      })

      setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx))
      ticking = false
    }

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateActiveStep)
        ticking = true
      }
    }

    updateActiveStep()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  const scrollToStep = (index: number) => {
    const el = stepRefs.current[index]
    if (!el) return
    setActiveIndex(index)
    el.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    })
  }

  const activeStep = METHODOLOGY_STEPS[activeIndex]
  const activeTheme = STEP_THEMES[activeIndex]

  return (
    <section
      id="methodology"
      className="relative bg-gradient-to-b from-slate-50 via-white to-slate-50 border-y border-slate-200/80 py-16 md:py-24"
    >
      {/* Section Header */}
      <div className="container text-center mb-12 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-widest mb-3.5 shadow-2xs">
          <Sparkle size={13} weight="fill" className="text-blue-600" />
          <span>How It Works</span>
        </div>
        <h2 className="font-['Plus_Jakarta_Sans'] text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 mb-3.5">
          A System That Gets You Hired
        </h2>
        <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
          Four deliberate phases engineered by hiring leaders to turn raw motivation into production-ready software engineering mastery.
        </p>
      </div>

      {/* Scroll-Synced Split Showcase */}
      <div className="container max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Scrolling Phase Narrative Blocks */}
          <div className="lg:col-span-5 relative space-y-6 lg:space-y-16 lg:py-6">
            {METHODOLOGY_STEPS.map((step, i) => {
              const isActive = i === activeIndex
              const theme = STEP_THEMES[i]
              const IconComponent = ICON_MAP[step.icon as keyof typeof ICON_MAP]
              const focusTags = STEP_FOCUS_TAGS[i]

              return (
                <div
                  key={step.step}
                  ref={(el) => {
                    stepRefs.current[i] = el
                  }}
                  onClick={() => scrollToStep(i)}
                  className={`relative rounded-2xl p-5 sm:p-6 border transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-white border-slate-200/90 shadow-[0_18px_45px_-15px_rgba(15,23,42,0.10)] opacity-100'
                      : 'bg-white/60 border-slate-200/60 opacity-100 lg:opacity-50 lg:hover:opacity-85'
                  }`}
                >
                  {/* Colored active left indicator bar */}
                  <span
                    className={`hidden lg:block absolute left-0 top-5 bottom-5 w-1 rounded-r-full transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{ backgroundColor: theme.accent }}
                  />

                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center border transition-colors duration-300 shrink-0"
                        style={{
                          backgroundColor: isActive ? theme.badgeBg : '#F8FAFC',
                          borderColor: isActive ? theme.badgeBorder : '#E2E8F0',
                        }}
                      >
                        {IconComponent && (
                          <IconComponent
                            size={22}
                            color={isActive ? theme.accent : '#64748B'}
                            weight={isActive ? 'duotone' : 'regular'}
                          />
                        )}
                      </div>

                      <span
                        className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border transition-colors duration-300"
                        style={{
                          backgroundColor: isActive ? theme.badgeBg : '#F8FAFC',
                          borderColor: isActive ? theme.badgeBorder : '#E2E8F0',
                          color: isActive ? theme.badgeText : '#64748B',
                        }}
                      >
                        Step {step.step}
                      </span>
                    </div>

                    <span
                      className="hidden lg:inline-block text-[11px] font-mono font-bold transition-opacity duration-300"
                      style={{ color: isActive ? theme.accent : '#94A3B8' }}
                    >
                      0{i + 1} / 0{METHODOLOGY_STEPS.length}
                    </span>
                  </div>

                  <h3 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-sm font-semibold text-slate-700 mb-2.5">{step.subtitle}</p>
                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{step.body}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                    {focusTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border"
                        style={{
                          backgroundColor: isActive ? theme.badgeBg : '#F8FAFC',
                          borderColor: isActive ? theme.badgeBorder : '#E2E8F0',
                          color: isActive ? theme.badgeText : '#475569',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Mobile / Tablet Inline Preview */}
                  <div className="mt-5 lg:hidden">
                    <StepPreviewPanel stepIndex={i} prefersReduced={prefersReduced} />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right Column (Desktop): Sticky Morphing Preview Stage */}
          <div className="hidden lg:block lg:col-span-7 lg:sticky lg:top-28">
            <div className="relative rounded-3xl bg-[#F8FAFC] border border-slate-200/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.08)] overflow-hidden">
              {/* Top Phase Bar + Stepper Progress */}
              <div className="bg-white border-b border-slate-200/80 px-6 xl:px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="text-xs font-bold px-3 py-1 rounded-full border transition-colors duration-300"
                    style={{
                      backgroundColor: activeTheme.badgeBg,
                      borderColor: activeTheme.badgeBorder,
                      color: activeTheme.badgeText,
                    }}
                  >
                    {activeTheme.label}
                  </span>
                  <span className="text-xs font-mono text-slate-400 font-semibold">
                    {activeStep.step} / 0{METHODOLOGY_STEPS.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {METHODOLOGY_STEPS.map((step, i) => (
                    <button
                      key={step.step}
                      type="button"
                      onClick={() => scrollToStep(i)}
                      aria-label={`Scroll to ${step.title}`}
                      className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                      style={{
                        width: i === activeIndex ? 26 : 10,
                        backgroundColor: i === activeIndex ? STEP_THEMES[i].accent : '#CBD5E1',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Crisp Dot-Matrix Stage Canvas */}
              <div
                className="p-6 xl:p-8 min-h-[410px] flex flex-col justify-center"
                style={{
                  backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeIndex}
                    initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -14, scale: 0.985 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <StepPreviewPanel stepIndex={activeIndex} prefersReduced={prefersReduced} />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Bottom Scroll Hint */}
              <div className="bg-white border-t border-slate-200/80 px-6 xl:px-8 py-3.5 flex items-center justify-between text-xs text-slate-500">
                <span>Scroll to step through all 4 phases</span>
                <span className="font-semibold text-slate-700">{activeStep.title}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
