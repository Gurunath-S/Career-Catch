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
    title: 'Demos & Workshops',
    detail: 'Coordinate 1-on-1 sessions and live events.',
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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 font-inter text-[#101B3C] antialiased selection:bg-[#0056D2] selection:text-white">
      {/* ─── LEFT HALF: BRAND & PORTAL CONTEXT ─── */}
      <div className="bg-[#101B3C] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-32 -right-32 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(21, 94, 239, 0.25), transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-32 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255, 159, 28, 0.14), transparent 70%)' }}
        />

        {/* Top Brand Mark */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 select-none">
            <svg
              width="34"
              height="34"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M16 4C9.37 4 4 9.37 4 16C4 22.63 9.37 28 16 28C21.4 28 25.95 24.45 27.5 19.5"
                stroke="#3B82F6"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M27.8 13.5C27.2 9.8 24.6 6.8 21.2 5.2"
                stroke="#FF9F1C"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle cx="15.5" cy="16" r="3.2" fill="#3B82F6" />
              <circle cx="19.5" cy="12" r="1.8" fill="#FF9F1C" />
            </svg>
            <span className="font-display font-extrabold text-[22px] tracking-tight text-white leading-none">
              CareerCatch
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-blue-200 border border-white/15">
            Admin Portal
          </span>
        </div>

        {/* Middle Narrative */}
        <div className="relative z-10 my-10 lg:my-0 max-w-md space-y-7">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight leading-snug text-white">
              Manage your academy from one workspace.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Keep courses, student records, and admissions moving smoothly without switching tools.
            </p>
          </div>

          <div className="space-y-4 pt-1">
            {CONSOLE_AREAS.map(({ icon: Icon, title, detail }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-[#FF9F1C]">
                  <Icon size={18} weight="duotone" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">{title}</div>
                  <div className="text-xs text-slate-300 leading-relaxed">{detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quiet Footer */}
        <p className="relative z-10 text-xs text-slate-400">
          Authorized CareerCatch staff access only.
        </p>
      </div>

      {/* ─── RIGHT HALF: SIGN-IN FORM ─── */}
      <div className="bg-white p-8 sm:p-12 lg:p-16 flex flex-col justify-center items-center">
        <div className="w-full max-w-[380px]">
          <div className="mb-7">
            <h2 className="text-2xl font-extrabold text-[#101B3C] font-display tracking-tight">
              Administrator Sign In
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Enter your staff credentials to continue.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2"
            >
              <WarningCircle size={16} weight="bold" className="shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <EnvelopeSimple
                  size={17}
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
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#0056D2]/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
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
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#0056D2]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#0056D2] hover:bg-[#00419e] active:bg-[#003580] text-white text-sm font-bold transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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

          {/* Subtle demo helper */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="truncate">
              Demo: <span className="font-medium text-slate-700">admin@careercatch.in</span>
            </span>
            <button
              type="button"
              onClick={handleFillDemo}
              className="font-semibold text-[#0056D2] hover:text-[#00419e] hover:underline cursor-pointer shrink-0"
            >
              Fill credentials
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
