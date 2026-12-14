"use client"

import { useState, type FormEvent } from 'react'
import { apiService } from '@/services/api'
import { showToast } from '@/lib/toast'
import {
  CheckCircle,
  CircleNotch,
  PaperPlaneRight,
  PhoneCall,
  WhatsappLogo,
  MapPin,
  Check,
  EnvelopeSimple,
} from '@phosphor-icons/react'

const TRACK_OPTIONS = [
  'Full Stack Web',
  'Data Science & AI',
  'UI/UX Design',
  'Cloud Computing (AWS)',
  'React & Node.js',
  'DevOps & CI/CD',
]

const HIGHLIGHTS = [
  'Syllabus breakdown and prerequisite guidance for your background',
  'Help picking the right self-paced course and project path',
  'Support with course demo access and instant enrollment',
]

const FIELD_CLASS =
  'w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#101B3C] placeholder:text-[#667085] text-sm focus:outline-none focus:bg-white focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 transition-all'

export default function EnquiryCTA() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [college, setCollege] = useState('')
  const [currentYear, setCurrentYear] = useState('3rd Year / 4th Year')
  const [selectedTrack, setSelectedTrack] = useState(TRACK_OPTIONS[0])
  const [message, setMessage] = useState('')

  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!fullName.trim()) errs.fullName = 'Please enter your full name.'
    if (!email.trim() || !email.includes('@')) errs.email = 'Please provide a valid email address.'
    const cleanedPhone = phone.replace(/\D/g, '')
    if (!cleanedPhone || cleanedPhone.length < 10) {
      errs.phone = 'Please provide a valid 10-digit phone number.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      await apiService.submitEnquiry({
        fullName,
        email,
        phone,
        college,
        currentYear,
        course: selectedTrack,
        message,
      })
      setSubmitted(true)
      showToast.success('Enquiry submitted! Our academic team will reach out shortly.')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit enquiry. Please try again.'
      showToast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      id="enquiry"
      className="section-pad bg-[#F0F6FF] text-[#101B3C] border-b border-[#DBEAFE] relative"
    >
      {/* Anchor targets so #contact and #enroll also point directly here */}
      <div id="contact" className="absolute -top-16" />
      <div id="enroll" className="absolute -top-16" />

      <div className="container relative z-10">
        {/* Section Heading matching other page sections */}
        <div className="text-center max-w-2xl mx-auto mb-12 md:mb-14">
          <p className="text-eyebrow mb-2">Course Enquiry</p>
          <h2 className="font-['Plus_Jakarta_Sans'] text-3xl md:text-5xl font-extrabold tracking-tight text-[#101B3C] mb-4 leading-tight">
            Find the Right Course for Your Goal
          </h2>
          <p className="font-['Inter'] text-base md:text-lg text-[#475467] leading-relaxed">
            Have questions before enrolling? Compare syllabi, prerequisites, and course demos with our team.
          </p>
        </div>

        <div
          id="enrollment-form-card"
          className="w-full rounded-3xl border border-[#DBEAFE] bg-white shadow-[0_20px_50px_-15px_rgba(21,94,239,0.1)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-all duration-300"
        >
          {/* Left Panel: Vibrant Brand Blue (#155EEF) Context & Direct Channels */}
          <div
            className="lg:col-span-5 text-white p-8 sm:p-10 lg:p-11 flex flex-col justify-between gap-8 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #155EEF 0%, #1D4ED8 55%, #1E40AF 100%)',
            }}
          >
            {/* Subtle luminous highlights */}
            <div
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-35 blur-3xl"
              style={{ background: 'radial-gradient(circle, #60A5FA 0%, transparent 70%)' }}
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full opacity-20 blur-3xl"
              style={{ background: 'radial-gradient(circle, #FF9F1C 0%, transparent 70%)' }}
            />

            <div className="relative z-10 space-y-6">
              <div className="space-y-2.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-xs font-bold backdrop-blur-xs">
                  Guidance &amp; Syllabus Support
                </span>
                <h3 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-[28px] font-extrabold tracking-tight text-white leading-snug">
                  Not sure which course fits best?
                </h3>
                <p className="font-['Inter'] text-sm text-blue-100/95 leading-relaxed">
                  Tell us your background and target role — we&apos;ll help you pick the right self-paced course and project track.
                </p>
              </div>

              <ul className="space-y-3.5 pt-1">
                {HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-white">
                    <span className="w-5 h-5 rounded-full bg-white/20 border border-white/30 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check size={12} weight="bold" />
                    </span>
                    <span className="leading-snug text-[13px] sm:text-sm text-blue-50 font-medium">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Direct Contact Card */}
            <div className="relative z-10 bg-white/12 backdrop-blur-md rounded-2xl border border-white/20 p-5 space-y-4">
              <div>
                <span className="text-[11px] font-semibold text-blue-100/90 block mb-1">
                  Talk to our team (Mon – Sat, 9 AM – 9 PM IST)
                </span>
                <a
                  href="tel:18008902282"
                  className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-white hover:text-blue-100 transition-colors inline-flex items-center gap-2.5"
                >
                  <span className="w-8 h-8 rounded-lg bg-white/15 text-[#FF9F1C] flex items-center justify-center border border-white/20">
                    <PhoneCall size={18} weight="fill" />
                  </span>
                  <span>1800-890-2282</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/15">
                <a
                  href="https://wa.me/919876543210"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition-colors shadow-xs"
                >
                  <WhatsappLogo size={16} weight="fill" />
                  <span>WhatsApp Us</span>
                </a>

                <a
                  href="mailto:hello@careercatch.in"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-100 hover:text-white transition-colors"
                >
                  <EnvelopeSimple size={15} />
                  <span>hello@careercatch.in</span>
                </a>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-blue-100/85">
                <MapPin size={14} weight="fill" className="text-[#FF9F1C]" />
                <span>Bengaluru &amp; Hyderabad</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Clean Enquiry Form */}
          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 bg-white">
            {submitted ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 max-w-md mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 border border-emerald-200/80">
                  <CheckCircle size={32} weight="fill" />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans'] text-2xl font-extrabold text-[#101B3C] mb-2">
                  Enquiry received
                </h3>
                <p className="text-sm text-[#475467] mb-6 leading-relaxed">
                  Thanks, <strong className="text-[#101B3C]">{fullName}</strong>. We have logged your interest in{' '}
                  <strong className="text-[#155EEF]">{selectedTrack}</strong> and will reach out to{' '}
                  <strong className="text-[#101B3C]">{email}</strong> shortly.
                </p>

                <div className="w-full bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] text-left mb-6 text-xs text-[#475467] space-y-2">
                  <p className="font-semibold text-[#101B3C]">What happens next</p>
                  <p>1. We share the detailed syllabus and project overview on {email}.</p>
                  <p>2. An advisor contacts you on {phone} to answer any course questions.</p>
                  <p>3. You can preview a course demo or enroll anytime for instant access.</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false)
                    setFullName('')
                    setEmail('')
                    setPhone('')
                    setMessage('')
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#F0F6FF] hover:bg-[#DBEAFE] text-[#101B3C] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Send another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-1">
                  <h3 className="font-['Plus_Jakarta_Sans'] text-2xl font-bold text-[#101B3C]">
                    Request course details
                  </h3>
                  <p className="text-xs sm:text-sm text-[#667085]">
                    Pick a course below and tell us how to reach you.
                  </p>
                </div>

                {/* Course Chips */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[#101B3C]">
                    Course of interest <span className="text-[#155EEF]">*</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {TRACK_OPTIONS.map((track) => {
                      const isSelected = selectedTrack === track
                      return (
                        <button
                          key={track}
                          type="button"
                          onClick={() => setSelectedTrack(track)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${isSelected
                            ? 'bg-[#155EEF] text-white border-[#155EEF] shadow-xs shadow-[#155EEF]/25'
                            : 'bg-[#F0F6FF]/70 hover:bg-[#EFF6FF] text-[#101B3C] border-[#DBEAFE]'
                            }`}
                        >
                          {track}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="form-full-name" className="block text-xs font-semibold text-[#101B3C] mb-1.5">
                      Full name <span className="text-[#155EEF]">*</span>
                    </label>
                    <input
                      id="form-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Vikramaditya Rathore"
                      className={FIELD_CLASS}
                    />
                    {errors.fullName && (
                      <p className="text-xs text-rose-600 mt-1">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="form-phone" className="block text-xs font-semibold text-[#101B3C] mb-1.5">
                      Phone number <span className="text-[#155EEF]">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#667085] font-semibold text-xs">
                        +91
                      </span>
                      <input
                        id="form-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98765 43210"
                        className={`${FIELD_CLASS} pl-11`}
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-xs text-rose-600 mt-1">{errors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Email & Background */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="form-email" className="block text-xs font-semibold text-[#101B3C] mb-1.5">
                      Email address <span className="text-[#155EEF]">*</span>
                    </label>
                    <input
                      id="form-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={FIELD_CLASS}
                    />
                    {errors.email && (
                      <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="form-current-year" className="block text-xs font-semibold text-[#101B3C] mb-1.5">
                      Current status / qualification
                    </label>
                    <input
                      id="form-current-year"
                      type="text"
                      value={currentYear}
                      onChange={(e) => setCurrentYear(e.target.value)}
                      placeholder="e.g. 3rd Year B.Tech / Working Dev"
                      className={FIELD_CLASS}
                    />
                  </div>
                </div>

                {/* College & Message */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="form-college" className="block text-xs font-semibold text-[#101B3C] mb-1.5">
                      College or company
                    </label>
                    <input
                      id="form-college"
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="e.g. RV College of Engineering"
                      className={FIELD_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="form-message" className="block text-xs font-semibold text-[#101B3C] mb-1.5">
                      Question or goal (optional)
                    </label>
                    <input
                      id="form-message"
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="e.g. Looking to switch into backend dev"
                      className={FIELD_CLASS}
                    />
                  </div>
                </div>

                {/* Submit */}
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-[11px] text-[#667085]">
                    No spam. Used only to share the syllabus and answer your query.
                  </p>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] bg-[#155EEF] hover:bg-[#124BBF] active:scale-[0.99] text-white font-semibold text-sm transition-all shadow-md shadow-[#155EEF]/20 cursor-pointer disabled:opacity-70 shrink-0 group"
                  >
                    {loading ? (
                      <>
                        <CircleNotch size={18} className="animate-spin" />
                        <span>Sending enquiry...</span>
                      </>
                    ) : (
                      <>
                        <span>Send enquiry</span>
                        <PaperPlaneRight
                          size={16}
                          weight="bold"
                          className="group-hover:translate-x-0.5 transition-transform"
                        />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
