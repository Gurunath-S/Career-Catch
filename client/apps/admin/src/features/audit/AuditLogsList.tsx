import { useState, useEffect, useMemo } from 'react'
import { adminApi, type AuditLogItem } from '../../services/adminApi'
import {
  ClockCounterClockwise,
  ShieldCheck,
  MagnifyingGlass,
  ArrowsClockwise,
  User,
  GraduationCap,
  CalendarCheck,
  EnvelopeSimple,
  Database,
  Code,
  X,
  CaretRight,
} from '@phosphor-icons/react'

export function AuditLogsList() {
  const [logs, setLogs] = useState<AuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('ALL')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const res = await adminApi.listAuditLogs({
        search: search.trim() || undefined,
        entity: entityFilter,
        action: actionFilter,
      })
      setLogs(res.data)
    } catch {
      // offline fallback
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [entityFilter, actionFilter])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchLogs()
  }

  const handleViewDetails = (log: AuditLogItem) => {
    setSelectedLog(log)
    setDetailsModalOpen(true)
  }

  const entities = ['ALL', 'Course', 'Enrollment', 'DemoRequest', 'Enquiry', 'User']
  const actions = [
    'ALL',
    'COURSE_CREATED',
    'COURSE_UPDATED',
    'COURSE_ARCHIVED',
    'COURSE_PUBLISHED',
    'STUDENT_ENROLLED',
    'ENROLLMENT_STATUS_UPDATED',
    'DEMO_STATUS_UPDATED',
    'ENQUIRY_UPDATED',
    'ADMIN_LOGIN',
  ]

  const stats = useMemo(() => {
    const total = logs.length
    const logins = logs.filter((l) => l.action === 'ADMIN_LOGIN').length
    const courses = logs.filter((l) => l.entity === 'Course').length
    const enrollments = logs.filter((l) => l.entity === 'Enrollment').length
    return { total, logins, courses, enrollments }
  }, [logs])

  const getActionBadgeColor = (action: string) => {
    if (action.includes('CREATED') || action.includes('ENROLLED')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    }
    if (action.includes('ARCHIVED') || action.includes('CANCELLED')) {
      return 'bg-amber-50 text-amber-700 border-amber-200'
    }
    if (action.includes('DELETED')) {
      return 'bg-rose-50 text-rose-700 border-rose-200'
    }
    if (action.includes('LOGIN')) {
      return 'bg-purple-50 text-purple-700 border-purple-200'
    }
    return 'bg-blue-50 text-blue-700 border-blue-200'
  }

  return (
    <div className="space-y-6 w-full min-w-0 font-inter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 font-display">
              Governance & Security Audit Logs
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
              Immutable Ledger
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Centralized immutable tracking of administrative mutations, course lifecycle events, student admissions, and privileged logins.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchLogs}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Audit Logs"
          >
            <ArrowsClockwise size={16} />
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Logged Events
          </span>
          <span className="text-xl font-bold text-slate-900 mt-1 block font-display">
            {stats.total}
          </span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-purple-700 uppercase tracking-wider block">
            Admin Logins
          </span>
          <span className="text-xl font-bold text-purple-900 mt-1 block font-display">
            {stats.logins}
          </span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">
            Course Mutations
          </span>
          <span className="text-xl font-bold text-blue-900 mt-1 block font-display">
            {stats.courses}
          </span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
            Admissions Events
          </span>
          <span className="text-xl font-bold text-emerald-900 mt-1 block font-display">
            {stats.enrollments}
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <MagnifyingGlass size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by operator email, action, entity, or ID..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {entities.map((ent) => (
              <option key={ent} value={ent}>
                {ent === 'ALL' ? 'All Entities' : ent}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {actions.map((act) => (
              <option key={act} value={act}>
                {act === 'ALL' ? 'All Actions' : act}
              </option>
            ))}
          </select>

          {(search || entityFilter !== 'ALL' || actionFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearch('')
                setEntityFilter('ALL')
                setActionFilter('ALL')
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-2 rounded transition-colors whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Audit Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
            <span>Loading security audit trail...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ShieldCheck size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No audit events match the query</span>
            <p className="text-[11px] text-slate-400">
              Administrative mutations across courses, students, and demos are recorded here in real-time.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Action Event</th>
                  <th className="py-3 px-4">Target Entity</th>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {logs.map((log) => {
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Action Event */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border font-sans ${getActionBadgeColor(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                      </td>

                      {/* Target Entity */}
                      <td className="py-3 px-4 font-sans text-xs">
                        <span className="font-semibold text-slate-800">{log.entity}</span>
                        {log.entityId && (
                          <span className="text-slate-400 font-mono text-[11px] ml-1.5">
                            #{log.entityId}
                          </span>
                        )}
                      </td>

                      {/* Operator */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-700 block">{log.actorEmail}</span>
                        <span className="text-[10px] text-slate-400 block">{log.actorId}</span>
                      </td>

                      {/* IP Address */}
                      <td className="py-3 px-4 text-slate-500">
                        {log.ipAddress || '127.0.0.1'}
                      </td>

                      {/* Timestamp */}
                      <td className="py-3 px-4 text-slate-600 font-sans text-xs">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>

                      {/* Payload */}
                      <td className="py-3 px-4 text-right">
                        {log.details ? (
                          <button
                            onClick={() => handleViewDetails(log)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold font-sans text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-1 rounded transition-colors cursor-pointer"
                          >
                            <Code size={13} />
                            Inspect
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-sans">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details JSON Inspector Modal */}
      {detailsModalOpen && selectedLog && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 font-inter">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <Code size={16} weight="bold" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-display">
                    Audit Event Payload #{selectedLog.id}
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {selectedLog.action} • {selectedLog.entity}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="p-6">
              <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto max-h-96 leading-relaxed">
                {JSON.stringify(selectedLog.details, null, 2)}
              </pre>
            </div>

            <div className="px-6 py-3 border-t border-slate-200/80 bg-slate-50/70 flex justify-end">
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3.5 py-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
