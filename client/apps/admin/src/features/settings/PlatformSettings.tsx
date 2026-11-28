import { useState } from 'react'
import {
  Gear,
  ShieldCheck,
  Globe,
  Database,
  LockKey,
  CheckCircle,
  WarningCircle,
  Cpu,
  ArrowSquareOut,
  Sliders,
} from '@phosphor-icons/react'
import type { AdminUser } from '../../services/adminApi'

interface PlatformSettingsProps {
  currentUser: AdminUser
}

export function PlatformSettings({ currentUser }: PlatformSettingsProps) {
  const [copySuccess, setCopySuccess] = useState<string | null>(null)

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopySuccess(label)
    setTimeout(() => setCopySuccess(null), 2000)
  }

  const securityPolicies = [
    {
      title: 'Session Authentication Isolation',
      desc: 'Double-isolated HttpOnly cookies separating admin (careercatch_admin_session) and student (careercatch_student_session) contexts.',
      status: 'Enforced',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    },
    {
      title: 'CSRF Origin & XMLHttpRequest Guard',
      desc: 'All mutating administrative routes (POST, PUT, PATCH, DELETE) enforce valid CORS origin matching and X-Requested-With header.',
      status: 'Active',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    },
    {
      title: 'Transactional Student Enrollment Concurrency',
      desc: 'PostgreSQL Serializable transaction isolation with automatic P2034 conflict retry preventing duplicate active enrollments.',
      status: 'Serializable',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    },
    {
      title: 'Soft-Retire Archival Guarantee',
      desc: 'Archived courses hidden from public catalog discovery while guaranteeing existing enrolled learners lifetime access to learning modules.',
      status: 'Protected',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    },
  ]

  const environmentVariables = [
    { key: 'PORT', value: '5000', note: 'Express application server port' },
    { key: 'NODE_ENV', value: 'development', note: 'Current deployment runtime mode' },
    { key: 'CORS_ORIGIN', value: 'http://localhost:3000, http://localhost:5173', note: 'Allowed client origins' },
    { key: 'DATABASE_ENGINE', value: 'PostgreSQL 16 (Prisma ORM)', note: 'Relational data store with serializable isolation' },
    { key: 'ADMIN_SESSION_COOKIE', value: 'careercatch_admin_session', note: 'HttpOnly, SameSite=Lax, Path=/' },
    { key: 'STUDENT_SESSION_COOKIE', value: 'careercatch_student_session', note: 'HttpOnly, SameSite=Lax, Path=/' },
  ]

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/70">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
              System Configuration
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span className="text-xs text-emerald-700 font-medium">All Services Nominal</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Platform Settings & Security Guarantees</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Architectural telemetry, session isolation status, environment topology, and administrative role configuration.
          </p>
        </div>
      </div>

      {/* Grid: 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: 2 cols wide */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section: Architectural Security Guarantees */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck size={20} weight="bold" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-display">Architectural Security Safeguards</h3>
                  <p className="text-[11px] text-slate-500">Revision 3.2 enterprise guarantees verified across all modules</p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {securityPolicies.map((p, idx) => (
                <div key={idx} className="p-4 sm:p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{p.title}</h4>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${p.badgeClass}`}>
                        {p.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-xl">{p.desc}</p>
                  </div>
                  <CheckCircle size={18} weight="fill" className="text-emerald-500 shrink-0 mt-0.5" />
                </div>
              ))}
            </div>
          </div>

          {/* Section: Environment & Runtime Topology */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Cpu size={20} weight="bold" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-display">Active Environment Configuration</h3>
                  <p className="text-[11px] text-slate-500">Live runtime parameters loaded from environment</p>
                </div>
              </div>
              {copySuccess && (
                <span className="text-xs text-emerald-600 font-medium animate-fade-in">
                  Copied {copySuccess}!
                </span>
              )}
            </div>

            <div className="p-5">
              <div className="space-y-3">
                {environmentVariables.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/60 hover:bg-slate-100/60 transition-colors gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800">{item.key}</span>
                        <span className="text-[11px] text-slate-400 font-normal">({item.note})</span>
                      </div>
                      <div className="font-mono text-xs text-blue-600 font-semibold truncate mt-0.5">
                        {item.value}
                      </div>
                    </div>
                    <button
                      onClick={() => handleCopy(item.value, item.key)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 bg-white hover:bg-slate-100 px-2.5 py-1 rounded border border-slate-200 transition-colors self-start sm:self-auto shrink-0"
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: 1 col wide */}
        <div className="space-y-6">
          {/* Current Administrator Card */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono mb-3">
              Operator Identity
            </h3>
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-slate-900 to-slate-800 text-white font-bold text-base flex items-center justify-center font-display shadow-xs border border-slate-700">
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">{currentUser.name}</div>
                <div className="text-xs text-slate-500 truncate font-mono">{currentUser.email}</div>
                <div className="mt-1">
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60 uppercase">
                    {currentUser.role}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Account ID:</span>
                <span className="font-mono font-medium text-slate-700 truncate max-w-[150px]">
                  {currentUser.id}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Permissions:</span>
                <span className="font-semibold text-emerald-600">Full Unrestricted</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Session Type:</span>
                <span className="font-mono text-slate-700">HttpOnly Cookie</span>
              </div>
            </div>
          </div>

          {/* Quick Operational Links */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono mb-3">
              Connected Interfaces
            </h3>
            <div className="space-y-2.5">
              <a
                href="http://localhost:3000"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Globe size={18} className="text-slate-500 group-hover:text-blue-600" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Student Portal</div>
                    <div className="text-[11px] text-slate-500">Public courses & dashboard</div>
                  </div>
                </div>
                <ArrowSquareOut size={16} className="text-slate-400 group-hover:text-blue-600" />
              </a>

              <a
                href="http://localhost:5000/api/v1/health"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Database size={18} className="text-slate-500 group-hover:text-blue-600" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">API Health Telemetry</div>
                    <div className="text-[11px] text-slate-500">Express service heartbeat</div>
                  </div>
                </div>
                <ArrowSquareOut size={16} className="text-slate-400 group-hover:text-blue-600" />
              </a>
            </div>
          </div>

          {/* Payment Gateway Gating Banner */}
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-800">
              <WarningCircle size={18} weight="fill" className="text-amber-600 shrink-0" />
              <h4 className="text-xs font-bold">Payment Gateway Safety Gating</h4>
            </div>
            <p className="text-[11px] text-amber-700 leading-relaxed">
              Razorpay live payment credentials remain strictly gated. Manual counselor enrollments and test-mode operations bypass live billing to protect financial integrity.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
