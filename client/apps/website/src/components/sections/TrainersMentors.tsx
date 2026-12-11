"use client"

import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { LinkedinLogo, Briefcase, CaretDown } from '@phosphor-icons/react'
import { MENTORS } from '@/lib/constants'
import type { Mentor } from '@careercatch/shared-types'

const INITIAL_VISIBLE_MENTORS = 4

function MentorCard({
  mentor,
  index,
  prefersReduced,
  animateImmediately = false,
}: {
  mentor: Mentor
  index: number
  prefersReduced: boolean | null
  animateImmediately?: boolean
}) {
  const motionProps = prefersReduced
    ? {}
    : animateImmediately
      ? {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] as const },
        }
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.5, delay: index * 0.08 },
        }

  return (
    <motion.div
      {...motionProps}
      className="rounded-2xl bg-white border border-slate-200 p-5 hover:border-blue-400 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-blue-600/10 group flex flex-col justify-between"
    >
      <div>
        {/* Photo */}
        <div className="aspect-square w-full rounded-xl overflow-hidden mb-5 bg-slate-100 relative">
          <img
            src={mentor.avatar}
            alt={mentor.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-800 border border-slate-200 shadow-xs">
            {mentor.experience} Exp
          </div>
        </div>

        {/* Details */}
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-['Plus_Jakarta_Sans'] text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors tracking-tight">
            {mentor.name}
          </h3>
          <a
            href="https://linkedin.com"
            target="_blank"
            rel="noreferrer"
            className="text-slate-400 hover:text-blue-700 transition-colors"
            aria-label={`LinkedIn profile of ${mentor.name}`}
          >
            <LinkedinLogo size={18} weight="fill" />
          </a>
        </div>

        <div className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-1.5">
          <Briefcase size={14} />
          <span>
            {mentor.role} @ <strong className="text-slate-900 font-bold">{mentor.company}</strong>
          </span>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {mentor.tags?.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/80"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

export default function TrainersMentors() {
  const prefersReduced = useReducedMotion()
  const [showAll, setShowAll] = useState(false)

  const primaryMentors = MENTORS.slice(0, INITIAL_VISIBLE_MENTORS)
  const remainingMentors = MENTORS.slice(INITIAL_VISIBLE_MENTORS)
  const hasMore = remainingMentors.length > 0

  return (
    <section id="mentors" className="py-20 md:py-28 bg-white text-slate-800 border-b border-slate-200/80 relative">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-eyebrow mb-2">Expert Faculty</p>
          <h2 className="font-['Plus_Jakarta_Sans'] text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-4">
            Learn from Industry Insiders
          </h2>
          <p className="font-['Inter'] text-base md:text-lg text-slate-600 leading-relaxed">
            Direct guidance from active senior engineers, architects, and designers at high-scale tech giants.
          </p>
        </div>

        {/* Primary 4-column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {primaryMentors.map((mentor, idx) => (
            <MentorCard
              key={mentor.id}
              mentor={mentor}
              index={idx}
              prefersReduced={prefersReduced}
            />
          ))}
        </div>

        {/* Smoothly Expandable Remaining Mentors */}
        <AnimatePresence initial={false}>
          {showAll && hasMore && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
                {remainingMentors.map((mentor, idx) => (
                  <MentorCard
                    key={mentor.id}
                    mentor={mentor}
                    index={idx}
                    prefersReduced={prefersReduced}
                    animateImmediately
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {hasMore && (
          <div className="text-center mt-12">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              aria-expanded={showAll}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-all shadow-xs cursor-pointer"
            >
              <span>{showAll ? 'Show Fewer Mentors' : 'Meet All Mentors'}</span>
              <CaretDown
                size={15}
                weight="bold"
                className={`transition-transform duration-300 ${showAll ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
