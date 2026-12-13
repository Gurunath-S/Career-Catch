import { useState, type FormEvent } from 'react'
import { adminApi, type AdminUser } from '../../services/adminApi'
import {
  Lock,
  EnvelopeSimple,
  WarningCircle,
  ArrowRight,
  Eye,
  EyeSlash,
  GraduationCap,
  Users,
  CalendarCheck,
} from '@phosphor-icons/react'

interface AdminLoginProps {
  onLoginSuccess: (user: AdminUser) => void
}

const CONSOLE_AREAS = [
  {
    icon: GraduationCap,
    title: 'Courses & Curriculum',
    detail: 'Publish tracks, edit syllabi, and manage pricing.',
  },
  {
    icon: Users,
    title: 'Students & Admissions',
    detail: 'Track enrollments, profiles, and counselor inquiries.',
  },
  {
    icon: CalendarCheck,
    title: 'Course Demo Requests',
    detail: 'Review and manage student demo access requests.',
  },
]

export function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await adminApi.login(email.trim(), password)
      onLoginSuccess(user)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid administrator credentials'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleFillDemo = () => {
    setEmail('admin@careercatch.in')
    setPassword('Admin@2026')
    setError('')
  }

  return (
    <div
      className="min-h-screen w-full bg-[#739FD8] bg-cover bg-center bg-no-repeat p-4 sm:p-8 flex items-center justify-center text-slate-900 antialiased selection:bg-[#1677FF] selection:text-white"
      style={{
        backgroundImage: "url('/images/admin-login-bg.png?v=3')",
      }}
    >
      <div className="w-full max-w-5xl bg-white rounded-3xl border border-white/60 shadow-[0_20px_50px_rgba(15,40,80,0.22)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Context Panel */}
        <div className="lg:col-span-5 bg-slate-50/90 border-b lg:border-b-0 lg:border-r border-slate-200/70 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-10">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#1677FF]/30">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 32 32"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M16 5C9.92 5 5 9.92 5 16C5 22.08 9.92 27 16 27C21.02 27 25.25 23.64 26.57 19.05"
                    stroke="white"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M26.8 13.4C26.2 9.9 23.7 7.1 20.4 5.7"
                    stroke="#FFD166"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <circle cx="16" cy="16" r="3" fill="white" />
                </svg>
              </div>
              <span className="font-bold text-[19px] tracking-tight text-slate-900">
                CareerCatch
              </span>
            </div>
          </div>

          <div className="space-y-7">
            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-snug text-slate-900">
                Manage your academy from one workspace.
              </h1>
              <p className="text-sm text-slate-500 leading-relaxed">
                Keep courses, student records, and admissions moving smoothly in a unified portal.
              </p>
            </div>

            <div className="space-y-4">
              {CONSOLE_AREAS.map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0 text-[#1677FF]">
                    <Icon size={18} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-slate-900">{title}</div>
                    <div className="text-xs text-slate-500 leading-relaxed">{detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-400">Authorized CareerCatch staff access only.</p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-7">
              <h2 className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight">
                Administrator Sign In
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your staff credentials to continue.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2"
              >
                <WarningCircle size={16} weight="bold" className="shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[13px] font-semibold text-slate-700 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <EnvelopeSimple
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@careercatch.in"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-[#1677FF]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[13px] font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-[#1677FF]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-4 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-sm font-semibold transition-all shadow-sm shadow-[#1677FF]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin shrink-0" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={16} weight="bold" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="truncate">
                Demo: <span className="font-semibold text-slate-700">admin@careercatch.in</span>
              </span>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-xs font-semibold text-[#1677FF] hover:text-[#0F62E6] hover:underline shrink-0 cursor-pointer"
              >
                Use demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
