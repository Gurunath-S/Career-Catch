'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import {
  PlayCircle,
  FileCode,
  TerminalWindow,
  Globe,
  BookmarkSimple,
  Certificate,
  ArrowRight,
} from '@phosphor-icons/react'

const STATS = [
  { value: '40+', label: 'Structured Modules' },
  { value: '120+', label: 'Coding Exercises' },
  { value: '6+', label: 'Live Deployments' },
  { value: '100%', label: 'Self-Paced Access' },
]

const FEATURES = [
  {
    icon: PlayCircle,
    title: 'HD Recorded Lectures',
    description:
      'Learn on your schedule with structured, practitioner-led video lessons, speed controls, and lifetime access.',
  },
  {
    icon: FileCode,
    title: 'Downloadable Source Code',
    description:
      'Every module includes clean starter repositories, architecture notes, and production-ready configurations.',
  },
  {
    icon: TerminalWindow,
    title: '120+ Practical Exercises',
    description:
      'Reinforce every concept through hands-on coding drills, API challenges, and real debugging scenarios.',
  },
  {
    icon: Globe,
    title: '6+ Deployed Capstones',
    description:
      'Ship complete applications to Vercel, AWS, and Docker so hiring teams can inspect live working URLs.',
  },
  {
    icon: BookmarkSimple,
    title: 'Notes, Bookmarks & Q&A',
    description:
      'Capture personal study notes, save key video timestamps, and review topic Q&A right inside the player.',
  },
  {
    icon: Certificate,
    title: 'Verified Completion ID',
    description:
      'Unlock tamper-proof completion certificates with unique verification IDs ready for LinkedIn and resumes.',
  },
]

export default function CourseHighlights() {
  const prefersReduced = useReducedMotion()

  const reveal = (delay = 0) =>
    prefersReduced
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] as const },
        }

  return (
    <section
      id="highlights"
      className="py-20 md:py-28 bg-white border-y border-slate-200/80"
    >
      <div className="container max-w-6xl">
        {/* Centered Editorial Header */}
        <motion.div {...reveal(0)} className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F0F6FF] border border-[#BFDBFE] text-[#155EEF] text-xs font-bold uppercase tracking-widest mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#155EEF]" />
            Curriculum Standards
          </span>
          <h2 className="font-['Plus_Jakarta_Sans'] text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#101B3C] mb-4">
            What&apos;s Inside Every Course
          </h2>
          <p className="font-['Inter'] text-base md:text-lg text-slate-600 leading-relaxed">
            Everything you need to go from fundamentals to industry-ready engineering—structured for focused, self-paced progress.
          </p>
        </motion.div>

        {/* Clean Ice-Blue Horizontal Metric Strip */}
        <motion.div
          {...reveal(0.06)}
          className="rounded-2xl bg-[#F0F6FF] border border-[#BFDBFE]/80 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#BFDBFE]/70 mb-14 sm:mb-16"
        >
          {STATS.map((stat) => (
            <div key={stat.label} className="px-6 py-5 text-center">
              <span className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl font-black text-[#155EEF] block tabular-nums">
                {stat.value}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#101B3C] mt-1 block">
                {stat.label}
              </span>
            </div>
          ))}
        </motion.div>

        {/* Airy Borderless 3x2 Feature Grid (No Card Boxes, No Corner Gradients) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                {...reveal(0.05 * idx)}
                className="group flex flex-col items-start"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#F0F6FF] border border-[#BFDBFE]/80 text-[#155EEF] group-hover:bg-[#155EEF] group-hover:text-white group-hover:border-[#155EEF] flex items-center justify-center mb-5 transition-colors duration-200">
                  <Icon size={24} weight="duotone" />
                </div>

                <h3 className="font-['Plus_Jakarta_Sans'] text-lg font-extrabold text-[#101B3C] mb-2">
                  {feature.title}
                </h3>

                <p className="font-['Inter'] text-sm text-slate-600 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            )
          })}
        </div>

        {/* Clean Centered Action */}
        <div className="mt-14 pt-10 border-t border-slate-100 flex flex-col items-center justify-center text-center gap-3">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#155EEF] hover:bg-[#124BBF] text-white font-semibold text-sm transition-colors shadow-xs"
          >
            <span>Explore All Programs</span>
            <ArrowRight size={16} weight="bold" />
          </Link>
          <span className="text-xs font-medium text-slate-500">
            Self-paced HD modules · Full source code · Verified certificates
          </span>
        </div>
      </div>
    </section>
  )
}
