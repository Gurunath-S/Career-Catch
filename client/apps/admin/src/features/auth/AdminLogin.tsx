import { useState, type FormEvent } from 'react'
import { adminApi, type AdminUser } from '../../services/adminApi'
import {
  Lock,
  EnvelopeSimple,
  WarningCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeSlash,
  CheckCircle,
  Cpu,
  Database,
  LockKey,
  Lightning,
} from '@phosphor-icons/react'

interface AdminLoginProps {
  onLoginSuccess: (user: AdminUser) => void
}

export function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('admin@careercatch.in')
  const [password, setPassword] = useState('Admin@2026')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await adminApi.login(email, password)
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
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#080C17] font-inter text-slate-100 overflow-hidden selection:bg-blue-600 selection:text-white">
      {/* ─── LEFT: COMMAND CENTER BRAND & TELEMETRY SHOWCASE ─────────── */}
      <div className="lg:w-7/12 relative flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-gradient-to-br from-[#0B1120] via-[#090D1A] to-[#06080F]">
        {/* Subtle grid pattern background */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #60A5FA 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        {/* Ambient subtle light glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header / Brand */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white text-xl font-display shadow-lg shadow-blue-500/25 border border-blue-400/30">
              C
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-white font-display">
                  Career<span className="text-amber-400">Catch</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-400/20 uppercase tracking-widest">
                  Command Center v3.2
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                Enterprise Academic & Admissions Console
              </p>
            </div>
          </div>
        </div>

        {/* Hero Narrative & Architectural Guarantees */}
        <div className="relative z-10 my-12 lg:my-0 max-w-xl space-y-8">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight font-display">
              Orchestrate student journeys, curriculum, and admissions with precision.
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-normal">
              Unified administrative command for course authoring, 1-on-1 demo queues, inquiry conversion pipelines, and transactional student enrollment.
            </p>
          </div>

          {/* Security & Architectural Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-xs space-y-1">
              <div className="flex items-center gap-2 text-blue-400">
                <LockKey size={16} weight="bold" />
                <span className="text-xs font-bold text-slate-200">Zero-Trust Cookies</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                HttpOnly session cookies with strict SameSite=Lax & origin isolation.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-xs space-y-1">
              <div className="flex items-center gap-2 text-emerald-400">
                <Database size={16} weight="bold" />
                <span className="text-xs font-bold text-slate-200">Serializable Concurrency</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                PostgreSQL Serializable transactions prevent race conditions & duplicate enrollments.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-xs space-y-1">
              <div className="flex items-center gap-2 text-amber-400">
                <ShieldCheck size={16} weight="bold" />
                <span className="text-xs font-bold text-slate-200">Anti-CSRF Mutation Guard</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Strict XMLHttpRequest header checks on all mutating administrative routes.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-xs space-y-1">
              <div className="flex items-center gap-2 text-purple-400">
                <Cpu size={16} weight="bold" />
                <span className="text-xs font-bold text-slate-200">Full-Spectrum Modules</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Curriculum studio, student directory, counselor queues, and masterclasses.
              </p>
            </div>
          </div>
        </div>

        {/* Footer / Telemetry status */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 pt-6 border-t border-slate-800/60 font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-400">SYSTEM OPERATIONAL • REGION: AP-SOUTH-1</span>
          </div>
          <span className="text-[11px]">POSTGRESQL 16 • PRISMA 6 • REST API</span>
        </div>
      </div>

      {/* ─── RIGHT: REFINED AUTHENTICATION PORTAL ────────────────────── */}
      <div className="lg:w-5/12 flex flex-col justify-center items-center p-6 sm:p-12 bg-[#0A0E1A] relative">
        <div className="w-full max-w-md space-y-6">
          {/* Card Title */}
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-400 text-[11px] font-semibold mb-2">
              <ShieldCheck size={14} weight="bold" />
              <span>Privileged Access Only</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-display">
              Administrator Sign In
            </h2>
            <p className="text-xs text-slate-400">
              Enter your verified credentials to access the CareerCatch management console.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-150">
              <WarningCircle size={18} weight="bold" className="shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Operator Email Address
              </label>
              <div className="relative">
                <EnvelopeSimple
                  size={17}
                  className="absolute left-3.5 top-3 text-slate-500 pointer-events-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@careercatch.in"
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-900/90 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {showPassword ? <EyeSlash size={13} /> : <Eye size={13} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-3 text-slate-500 pointer-events-none"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-900/90 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all font-mono"
                />
              </div>
            </div>

            {/* Quick Demo Credentials Pill */}
            <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] flex items-center justify-between gap-2">
              <div className="text-slate-400">
                <span className="font-semibold text-slate-300">Default SuperAdmin:</span>{' '}
                <span className="font-mono text-slate-400">admin@careercatch.in</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-[10px] font-bold text-blue-400 hover:text-blue-300 px-2 py-1 rounded bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 transition-colors cursor-pointer shrink-0"
              >
                Auto-fill
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span>Authenticating operator credentials...</span>
              ) : (
                <>
                  <span>Sign In to Command Center</span>
                  <ArrowRight size={15} weight="bold" />
                </>
              )}
            </button>
          </form>

          {/* Security Audit Badge */}
          <div className="pt-2 text-center">
            <p className="text-[10px] text-slate-500 flex items-center justify-center gap-1.5">
              <CheckCircle size={13} className="text-emerald-500" />
              <span>Session encrypted via 256-bit JWT & HttpOnly cookie governance</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
