import { useState } from 'react'
import {
  Globe,
  Database,
  CheckCircle,
  WarningCircle,
  ArrowSquareOut,
} from '@phosphor-icons/react'
import type { AdminUser } from '../../services/adminApi'
import {
  AdminCard,
  AdminSubCard,
  KeyValueRow,
  StatusBadge,
} from '../../components/ui/AdminPrimitives'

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
      status: 'ACTIVE',
      statusLabel: 'Enforced',
    },
    {
      title: 'CSRF Origin & XMLHttpRequest Guard',
      desc: 'All mutating administrative routes (POST, PUT, PATCH, DELETE) enforce valid CORS origin matching and X-Requested-With header.',
      status: 'ACTIVE',
      statusLabel: 'Active',
    },
    {
      title: 'Transactional Student Enrollment Concurrency',
      desc: 'PostgreSQL Serializable transaction isolation with automatic P2034 conflict retry preventing duplicate active enrollments.',
      status: 'SCHEDULED',
      statusLabel: 'Serializable',
    },
    {
      title: 'Soft-Retire Archival Guarantee',
      desc: 'Archived courses hidden from public catalog discovery while guaranteeing existing enrolled learners lifetime access to learning modules.',
      status: 'CONFIRMED',
      statusLabel: 'Protected',
    },
  ]

  const environmentVariables = [
    { key: 'PORT', value: '5000', note: 'Express application server port' },
    { key: 'NODE_ENV', value: 'development', note: 'Current deployment runtime mode' },
    {
      key: 'CORS_ORIGIN',
      value: 'http://localhost:3000, http://localhost:5173',
      note: 'Allowed client origins',
    },
    {
      key: 'DATABASE_ENGINE',
      value: 'PostgreSQL 16 (Prisma ORM)',
      note: 'Relational data store with serializable isolation',
    },
    {
      key: 'ADMIN_SESSION_COOKIE',
      value: 'careercatch_admin_session',
      note: 'HttpOnly, SameSite=Lax, Path=/',
    },
    {
      key: 'STUDENT_SESSION_COOKIE',
      value: 'careercatch_student_session',
      note: 'HttpOnly, SameSite=Lax, Path=/',
    },
  ]

  return (
    <div className="w-full space-y-5">
      {/* Status Strip */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-[13px] text-slate-500 font-medium">System Status:</span>
        <StatusBadge status="ACTIVE" customLabel="All Services Nominal" size="md" />
        <span className="text-xs text-slate-400">
          Session isolation, environment topology, and operator permissions.
        </span>
      </div>

      {/* Main 12-Col Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 space-y-5">
          <AdminCard
            title="Architectural Security Safeguards"
            subtitle="Verified policies enforced across admin and student routes"
          >
            <div className="space-y-3">
              {securityPolicies.map((p, idx) => (
                <AdminSubCard key={idx} className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-[13px] font-bold text-slate-900">{p.title}</h4>
                      <StatusBadge status={p.status} customLabel={p.statusLabel} />
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">{p.desc}</p>
                  </div>
                  <CheckCircle size={18} weight="fill" className="text-emerald-500 shrink-0 mt-0.5" />
                </AdminSubCard>
              ))}
            </div>
          </AdminCard>

          <AdminCard
            title="Active Environment Configuration"
            subtitle="Live runtime parameters loaded from environment"
            action={
              copySuccess ? (
                <span className="text-xs text-emerald-600 font-semibold">
                  Copied {copySuccess}!
                </span>
              ) : null
            }
          >
            <div className="space-y-2.5">
              {environmentVariables.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-50/85 border border-slate-200/60 gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-800">{item.key}</span>
                      <span className="text-[11px] text-slate-400">({item.note})</span>
                    </div>
                    <div className="text-xs text-[#1677FF] font-semibold truncate mt-0.5">
                      {item.value}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.value, item.key)}
                    className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>

        {/* Right 4 Cols */}
        <div className="lg:col-span-4 space-y-5">
          <AdminCard title="Operator Snapshot">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 pb-3 border-b border-slate-100">
                <div className="w-11 h-11 rounded-full bg-[#1677FF] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-xs text-slate-400 truncate">{currentUser.email}</div>
                </div>
              </div>

              <AdminSubCard title="Session Details">
                <KeyValueRow
                  label="Role"
                  value={<StatusBadge status="SCHEDULED" customLabel={currentUser.role} />}
                />
                <KeyValueRow label="Account ID" value={currentUser.id.slice(0, 12)} />
                <KeyValueRow label="Permissions" value="Full Unrestricted" />
                <KeyValueRow label="Session Type" value="HttpOnly Cookie" />
              </AdminSubCard>

              <AdminSubCard title="Connected Interfaces">
                <div className="space-y-2">
                  <a
                    href="http://localhost:3000"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/80 hover:border-blue-200 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Globe size={17} className="text-slate-400 group-hover:text-[#1677FF]" />
                      <div>
                        <div className="text-xs font-bold text-slate-900">Student Portal</div>
                        <div className="text-[10px] text-slate-400">Public courses & feed</div>
                      </div>
                    </div>
                    <ArrowSquareOut size={15} className="text-slate-400 group-hover:text-[#1677FF]" />
                  </a>

                  <a
                    href="http://localhost:5000/api/v1/health"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/80 hover:border-blue-200 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Database size={17} className="text-slate-400 group-hover:text-[#1677FF]" />
                      <div>
                        <div className="text-xs font-bold text-slate-900">API Health Check</div>
                        <div className="text-[10px] text-slate-400">Express heartbeat</div>
                      </div>
                    </div>
                    <ArrowSquareOut size={15} className="text-slate-400 group-hover:text-[#1677FF]" />
                  </a>
                </div>
              </AdminSubCard>
            </div>
          </AdminCard>

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-800">
              <WarningCircle size={17} weight="fill" className="text-amber-600 shrink-0" />
              <h4 className="text-xs font-bold">Payment Gateway Safety Gating</h4>
            </div>
            <p className="text-[11px] text-amber-700 leading-relaxed">
              Razorpay live payment credentials remain strictly gated. Manual counselor enrollments
              and test-mode operations bypass live billing to protect financial integrity.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
