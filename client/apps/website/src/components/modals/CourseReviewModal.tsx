'use client'

import React, { useState, type FormEvent } from 'react'
import { X, Star, CheckCircle, ChatTeardropText } from '@phosphor-icons/react'
import { showToast } from '@/lib/toast'

export interface ReviewSubmission {
  name: string
  role?: string
  avatar?: string | null
  rating: number
  title?: string
  text: string
}

interface CourseReviewModalProps {
  isOpen: boolean
  onClose: () => void
  courseTitle: string
  currentUser?: { name?: string; email?: string; role?: string; avatar?: string | null } | null
  onSubmitReview: (review: ReviewSubmission) => void
}

const RATING_LABELS: Record<number, string> = {
  5: '5.0 — Exceptional! Exceeded expectations',
  4: '4.0 — Very Good! Highly recommend',
  3: '3.0 — Good, learned several useful concepts',
  2: '2.0 — Fair, could use more depth',
  1: '1.0 — Poor, did not meet expectations',
}

export function CourseReviewModal({
  isOpen,
  onClose,
  courseTitle,
  currentUser,
  onSubmitReview,
}: CourseReviewModalProps) {
  const [rating, setRating] = useState<number>(5)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [text, setText] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isSuccess, setIsSuccess] = useState<boolean>(false)

  if (!isOpen) return null

  const activeRating = hoverRating !== null ? hoverRating : rating
  const studentName = currentUser?.name?.trim() || currentUser?.email?.split('@')[0] || 'Learner'
  const userInitials =
    studentName
      .split(' ')
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'ST'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!rating || rating < 1) {
      setError('Please select a star rating between 1 and 5.')
      return
    }

    if (!text.trim() || text.trim().length < 15) {
      setError('Please write at least 15 characters of detailed feedback.')
      return
    }

    if (text.length > 1000) {
      setError('Feedback cannot exceed 1000 characters.')
      return
    }

    setIsSubmitting(true)

    // Simulate minor dispatch latency
    setTimeout(() => {
      onSubmitReview({
        name: studentName,
        role: 'Learner',
        avatar: currentUser?.avatar || null,
        rating,
        title: `${rating}.0 Star Review`,
        text: text.trim(),
      })
      setIsSubmitting(false)
      setIsSuccess(true)
      showToast.success('Review published! Thank you for sharing your feedback.')

      setTimeout(() => {
        setIsSuccess(false)
        setText('')
        onClose()
      }, 1300)
    }, 350)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-slate-100 bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-md bg-blue-100 text-[#0056D2]">
                <ChatTeardropText size={18} weight="fill" />
              </span>
              <h3 className="text-base sm:text-lg font-bold font-['Plus_Jakarta_Sans'] text-slate-900">
                Write a Course Review
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1 line-clamp-1">
              {courseTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="Close review modal"
          >
            <X size={20} />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle size={32} weight="fill" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
              Thank You for Your Review!
            </h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              Your feedback has been published and helps fellow students make informed career decisions.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-600">
                {error}
              </div>
            )}

            {/* Posting as student banner */}
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="w-7 h-7 rounded-full bg-[#0056D2] text-white font-bold text-[11px] flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={studentName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userInitials
                )}
              </div>
              <div className="min-w-0 text-xs text-slate-600 truncate">
                <span>Posting as </span>
                <strong className="text-slate-900 font-semibold">{studentName}</strong>
              </div>
            </div>

            {/* Star Rating Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Overall Course Rating <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = star <= activeRating
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      className="p-1 focus:outline-hidden transition-transform hover:scale-110 cursor-pointer"
                      title={`${star} star`}
                    >
                      <Star
                        size={28}
                        weight={isFilled ? 'fill' : 'regular'}
                        className={isFilled ? 'text-amber-400' : 'text-slate-300'}
                      />
                    </button>
                  )
                })}
              </div>
              <p className="text-xs font-medium text-amber-600 mt-1 min-h-[16px]">
                {RATING_LABELS[activeRating] || ''}
              </p>
            </div>

            {/* Feedback Content with 1000 character maximum */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-800">
                  Your Feedback <span className="text-rose-500">*</span>
                </label>
                <span className={`text-[11px] ${text.length >= 1000 ? 'text-rose-500 font-semibold' : 'text-slate-400'}`}>
                  {text.length} / 1000 chars (min 15)
                </span>
              </div>
              <textarea
                required
                rows={5}
                maxLength={1000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="What did you like most about the course? How were the hands-on projects, assignments, and explanations?"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0056D2] focus:ring-1 focus:ring-[#0056D2] resize-none leading-relaxed"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || text.trim().length < 15 || text.length > 1000}
                className="px-5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#00419e] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                {isSubmitting ? (
                  <span>Submitting...</span>
                ) : (
                  <span>Submit Review</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
