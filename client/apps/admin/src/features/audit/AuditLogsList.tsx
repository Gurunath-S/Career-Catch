import { useState, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { adminApi, type AuditLogItem } from '../../services/adminApi'
import { AdminCard, StatusBadge } from '../../components/ui/AdminPrimitives'
import { showToast } from '../../lib/toast'
import {
  ShieldCheck,
  MagnifyingGlass,
  ArrowsClockwise,
  Code,
  X,
} from '@phosphor-icons/react'

export function AuditLogsList() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('ALL')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)

  const logsQuery = useQuery({
    queryKey: [
      'admin',
      'audit-logs',
      { search: submittedSearch, entity: entityFilter, action: actionFilter },
    ],
    queryFn: ({ signal }) =>
      adminApi.listAuditLogs(
        {
          search: submittedSearch || undefined,
          entity: entityFilter,
          action: actionFilter,
        },
        signal
      ),
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    if (logsQuery.error) {
      const msg =
        logsQuery.error instanceof Error ? logsQuery.error.message : 'Failed to load audit logs'
      showToast.error(msg)
    }
  }, [logsQuery.error])

  const logs = logsQuery.data?.data ?? []
  const loading = logsQuery.isPending

  const fetchLogs = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = search.trim()
    if (trimmed === submittedSearch) {
      fetchLogs()
    } else {
      setSubmittedSearch(trimmed)
    }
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
      return 'bg-emerald-50 text-emerald-600 border-emerald-200/70'
    }
    if (action.includes('ARCHIVED') || action.includes('CANCELLED')) {
      return 'bg-amber-50 text-amber-600 border-amber-200/70'
    }
    if (action.includes('DELETED')) {
      return 'bg-rose-50 text-rose-600 border-rose-200/70'
    }
    if (action.includes('LOGIN')) {
      return 'bg-indigo-50 text-indigo-600 border-indigo-200/70'
    }
    return 'bg-blue-50 text-[#1677FF] border-blue-200/70'
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <StatusBadge status="ACTIVE" customLabel="Immutable Ledger" />
          <p className="text-xs text-slate-500">
            Chronological log of administrative changes, admissions actions, and logins.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchLogs}
          className="p-2 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
          title="Refresh Audit Logs"
        >
          <ArrowsClockwise size={16} />
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {[
          { label: 'Logged Events', value: stats.total },
          { label: 'Admin Logins', value: stats.logins },
          { label: 'Course Mutations', value: stats.courses },
          { label: 'Admissions Events', value: stats.enrollments },
        ].map((metric) => (
          <div
            key={metric.label}
            className="p-4 bg-white rounded-2xl border border-slate-200/75 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
          >
            <span className="text-[11px] font-semibold text-slate-500 block">{metric.label}</span>
            <span className="text-2xl font-bold text-slate-900 mt-1.5 block tabular-nums">
              {metric.value}
            </span>
          </div>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <AdminCard bodyClassName="p-3.5">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <MagnifyingGlass
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit trail by operator email, action, entity, or ID..."
              className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900"
            />
          </form>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 cursor-pointer"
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
              className="text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 cursor-pointer"
            >
              {actions.map((act) => (
                <option key={act} value={act}>
                  {act === 'ALL' ? 'All Actions' : act}
                </option>
              ))}
            </select>

            {(search || entityFilter !== 'ALL' || actionFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setSubmittedSearch('')
                  setEntityFilter('ALL')
                  setActionFilter('ALL')
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2.5 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </AdminCard>

      {/* Audit Table */}
      <AdminCard className="overflow-hidden" bodyClassName="p-0">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
            <span>Loading security audit trail...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ShieldCheck size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No audit events match the query</span>
            <p className="text-[11px] text-slate-400">
              Administrative changes across courses, students, and demos are recorded here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-semibold text-slate-400">
                <tr>
                  <th className="py-3.5 px-5">Action Event</th>
                  <th className="py-3.5 px-4">Target Entity</th>
                  <th className="py-3.5 px-4">Operator</th>
                  <th className="py-3.5 px-4">IP Address</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-5 text-right">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${getActionBadgeColor(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">{log.entity}</span>
                      {log.entityId && (
                        <span className="text-slate-400 text-[11px] ml-1.5">#{log.entityId}</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-700 block">{log.actorEmail}</span>
                      <span className="text-[10px] text-slate-400 block">{log.actorId}</span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {log.ipAddress || '127.0.0.1'}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 text-xs">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      {log.details ? (
                        <button
                          type="button"
                          onClick={() => handleViewDetails(log)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                        >
                          <Code size={13} />
                          <span>Inspect</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Payload Modal */}
      {detailsModalOpen && selectedLog && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#1677FF] flex items-center justify-center text-white">
                  <Code size={16} weight="bold" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Audit Event Payload #{selectedLog.id}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {selectedLog.action} · {selectedLog.entity}
                  </span>
                </div>
              </div>
              <button
                type="button"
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

            <div className="px-6 py-3.5 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="text-xs font-semibold text-white bg-[#1677FF] hover:bg-[#0F62E6] px-4 py-2 rounded-xl transition-colors cursor-pointer"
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
