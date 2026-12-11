"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  RocketLaunch,
  ArrowRight,
  X,
  GraduationCap,
} from '@phosphor-icons/react'

import { useRouter } from 'next/navigation'
import { useStudentAuth } from '@/context/StudentAuthContext'

export default function FloatingEnrollButton() {
  const router = useRouter()
  const { user } = useStudentAuth()
  const [isVisible, setIsVisible] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)

  // Show after scrolling past 200px or after 2.5 seconds
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 200) {
        setIsVisible(true)
      }
    }

    const timer = setTimeout(() => {
      setIsVisible(true)
    }, 2500)

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      clearTimeout(timer)
    }
  }, [])

  const handleScrollToEnroll = () => {
    const target = document.getElementById('enquiry') || document.getElementById('enroll')
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })

      // Highlight the form card briefly
      const formCard = document.getElementById('enrollment-form-card')
      if (formCard) {
        formCard.classList.add('ring-4', 'ring-blue-500/40', 'scale-[1.01]')
        setTimeout(() => {
          formCard.classList.remove('ring-4', 'ring-blue-500/40', 'scale-[1.01]')
        }, 1800)
      }
    } else {
      router.push('/courses')
    }
  }

  if (user || !isVisible) return null

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 select-none font-['Inter']"
      role="complementary"
      aria-label="Enrollment quick action"
    >
      <AnimatePresence mode="wait">
        {isMinimized ? (
          /* Minimized circular button with notification badge */
          <motion.button
            key="minimized"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsMinimized(false)}
            className="group relative flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white shadow-xl shadow-blue-600/30 border border-blue-400/30 cursor-pointer"
            title="Open Admissions - Enroll Today"
            aria-label="Expand enrollment prompt"
          >
            <RocketLaunch size={26} weight="fill" className="group-hover:rotate-12 transition-transform duration-300" />
          </motion.button>
        ) : (
          /* Catchy expanded floating pill banner */
          <motion.div
            key="expanded"
            initial={{ y: 30, opacity: 0, scale: 0.92 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="relative bg-white/95 backdrop-blur-md rounded-2xl border border-blue-200/90 shadow-2xl shadow-blue-900/15 p-3.5 max-w-[340px] sm:max-w-[380px] overflow-hidden"
          >
            {/* Header row with status & minimize button */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                Admissions Open
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsMinimized(true)
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Minimize"
                  aria-label="Minimize enrollment prompt"
                >
                  <X size={14} weight="bold" />
                </button>
              </div>
            </div>

            {/* Content & Action */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/20">
                <GraduationCap size={24} weight="fill" />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <p className="font-['Plus_Jakarta_Sans'] text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight leading-snug">
                  Start to Enroll Today
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Expert Mentorship • Tech Career Track
                </p>
              </div>
            </div>

            {/* Clickable CTA button */}
            <button
              type="button"
              onClick={handleScrollToEnroll}
              className="mt-3 w-full py-2.5 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.99] text-white text-xs sm:text-sm font-bold transition-all shadow-md shadow-blue-700/20 flex items-center justify-center gap-2 cursor-pointer group"
            >
              <span>Enroll in Program</span>
              <ArrowRight
                size={14}
                weight="bold"
                className="group-hover:translate-x-1 transition-transform duration-200"
              />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
