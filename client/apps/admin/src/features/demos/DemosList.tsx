import { useState, useEffect, useMemo } from 'react'
import { DemoRequest, DemoRequestStatus } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import {
  CalendarCheck,
  Clock,
  User,
  Phone,
  EnvelopeSimple,
  Buildings,
  MagnifyingGlass,
  ArrowsClockwise,
  CheckCircle,
  WarningCircle,
  VideoCamera,
  ChatCircleText,
  X,
  PencilSimple,
  Check,
  UserCircleCheck,
} from '@phosphor-icons/react'

type DemoStatusFilter = 'ALL' | DemoRequestStatus

export function DemosList() {
  const [demos, setDemos] = useState<DemoRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DemoStatusFilter>('ALL')

  // Selected demo for scheduling/coordination modal
  const [selectedDemo, setSelectedDemo] = useState<DemoRequest | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [assignedTo, setAssignedTo] = useState('')
  const [targetStatus, setTargetStatus] = useState<DemoRequestStatus>('SCHEDULED')
  const [counselorNotes, setCounselorNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Feedback alerts
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchDemos = async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const res = await adminApi.listDemos({
        search: search.trim() || undefined,
        status: statusFilter,
      })
      setDemos(res.data)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load demo requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDemos()
  }, [statusFilter])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchDemos()
  }

  const handleOpenCoordinate = (demo: DemoRequest) => {
    setSelectedDemo(demo)
    setAssignedTo(demo.assignedTo || 'Admissions Counselor')
    setTargetStatus(demo.status || 'SCHEDULED')
    setCounselorNotes(demo.notes || '')
    setModalOpen(true)
  }

  const handleSaveCoordination = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDemo) return
    setSubmitting(true)
    setErrorMessage(null)

    try {
      const updated = await adminApi.updateDemoStatus(selectedDemo.id, {
        status: targetStatus,
        notes: counselorNotes.trim() || undefined,
        assignedTo: assignedTo.trim() || undefined,
      })

      setDemos((prev) => prev.map((d) => (d.id === selectedDemo.id ? updated : d)))
      setSuccessMessage(
        `Demo session #${selectedDemo.id} for "${selectedDemo.fullName}" updated to ${targetStatus}.`
      )
      setModalOpen(false)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update demo booking')
    } finally {
      setSubmitting(false)
    }
  }

  const handleQuickStatus = async (demo: DemoRequest, nextStatus: DemoRequestStatus) => {
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const updated = await adminApi.updateDemoStatus(demo.id, {
        status: nextStatus,
        notes: demo.notes || undefined,
        assignedTo: demo.assignedTo || undefined,
      })
      setDemos((prev) => prev.map((d) => (d.id === demo.id ? updated : d)))
      setSuccessMessage(`Demo #${demo.id} marked as ${nextStatus}.`)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update demo status')
    }
  }

  const stats = useMemo(() => {
    const total = demos.length
    const pending = demos.filter((d) => d.status === 'PENDING').length
    const scheduled = demos.filter((d) => d.status === 'SCHEDULED').length
    const completed = demos.filter((d) => d.status === 'COMPLETED').length
    return { total, pending, scheduled, completed }
  }, [demos])

  return (
    <div className="space-y-6 w-full min-w-0 font-inter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 font-display">
              1-on-1 Academic Demo Requests & Counselor Queues
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/60">
              Phase 4 Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Coordinate personalized counseling sessions, assign meeting links, and record evaluation notes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchDemos}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Demos"
          >
            <ArrowsClockwise size={16} />
          </button>
        </div>
      </div>

      {/* Operational Feedback Alerts */}
      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="bold" className="shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-800 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} weight="bold" className="shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status Metric Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-purple-50/70 border-purple-300 ring-1 ring-purple-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            All Sessions
          </span>
          <span className="text-xl font-bold text-slate-900 mt-1 block font-display">
            {stats.total}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('PENDING')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'PENDING'
              ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Pending Action
          </span>
          <span className="text-xl font-bold text-amber-900 mt-1 block font-display">
            {stats.pending}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('SCHEDULED')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'SCHEDULED'
              ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">
            Scheduled Demos
          </span>
          <span className="text-xl font-bold text-blue-900 mt-1 block font-display">
            {stats.scheduled}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('COMPLETED')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'COMPLETED'
              ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
            Completed Consults
          </span>
          <span className="text-xl font-bold text-emerald-900 mt-1 block font-display">
            {stats.completed}
          </span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <MagnifyingGlass size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search demo requests by learner name, email, phone, college, course..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
          />
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {(['ALL', 'PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED'] as DemoStatusFilter[]).map(
            (st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        {search && (
          <button
            onClick={() => {
              setSearch('')
              fetchDemos()
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-2 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            Clear Search
          </button>
        )}
      </div>

      {/* Demos Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
            <span>Loading academic demo requests...</span>
          </div>
        ) : demos.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <CalendarCheck size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No demo requests found</span>
            <p className="text-[11px] text-slate-400">
              Requests submitted through the website 1-on-1 booking portal will populate here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Learner Info</th>
                  <th className="py-3 px-4">Course Interest</th>
                  <th className="py-3 px-4">Preferred Slot</th>
                  <th className="py-3 px-4">Counselor / Notes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {demos.map((demo) => {
                  return (
                    <tr key={demo.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Learner Info */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-bold text-slate-900 block">{demo.fullName}</span>
                          <span className="text-[11px] text-slate-400 font-mono">{demo.email}</span>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            <span className="font-mono">{demo.phone}</span>
                            {demo.college && <span>• {demo.college}</span>}
                          </div>
                        </div>
                      </td>

                      {/* Course Interest */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-semibold text-slate-800 block">
                            {demo.courseInterest || 'General Career Counseling'}
                          </span>
                          {demo.message && (
                            <p className="text-[11px] text-slate-500 italic mt-0.5 line-clamp-1">
                              "{demo.message}"
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Preferred Slot */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-medium text-slate-800 block">
                            {demo.preferredDate
                              ? new Date(demo.preferredDate).toLocaleDateString()
                              : 'Immediate Slot'}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {demo.preferredTime || 'Flexible Timing'}
                          </span>
                        </div>
                      </td>

                      {/* Counselor & Notes */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                            <UserCircleCheck size={14} className="text-blue-600" />
                            {demo.assignedTo || 'Unassigned'}
                          </span>
                          {demo.notes && (
                            <span className="text-[10px] text-slate-500 block truncate max-w-xs mt-0.5">
                              {demo.notes}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            demo.status === 'SCHEDULED'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : demo.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : demo.status === 'CANCELLED'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {demo.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenCoordinate(demo)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                            title="Schedule & Assign Notes"
                          >
                            <PencilSimple size={13} />
                            Coordinate
                          </button>

                          {demo.status !== 'COMPLETED' && (
                            <button
                              onClick={() => handleQuickStatus(demo, 'COMPLETED')}
                              className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                              title="Mark Completed"
                            >
                              <Check size={14} weight="bold" />
                            </button>
                          )}

                          {demo.status !== 'CANCELLED' && (
                            <button
                              onClick={() => handleQuickStatus(demo, 'CANCELLED')}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                              title="Cancel Request"
                            >
                              <X size={14} weight="bold" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Coordination & Meeting Link Modal */}
      {modalOpen && selectedDemo && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 font-inter">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-xs">
                  <VideoCamera size={20} weight="bold" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 font-display">
                    Coordinate 1-on-1 Demo Session
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Learner: {selectedDemo.fullName} ({selectedDemo.email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveCoordination} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Coordination Status *</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as DemoRequestStatus)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="PENDING">PENDING — Waiting for counselor contact</option>
                  <option value="SCHEDULED">SCHEDULED — Meeting link assigned and confirmed</option>
                  <option value="COMPLETED">COMPLETED — Counseling session completed</option>
                  <option value="CANCELLED">CANCELLED — Learner or counselor cancelled</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Assigned Career Counselor</label>
                <input
                  type="text"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  placeholder="e.g. Anand Kumar (Lead Counselor)"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Meeting Link / Counseling Notes / Evaluation Summary
                </label>
                <textarea
                  rows={4}
                  value={counselorNotes}
                  onChange={(e) => setCounselorNotes(e.target.value)}
                  placeholder="e.g. Google Meet: meet.google.com/abc-defg-hij&#10;Scheduled for tomorrow 4:00 PM IST. Student interested in Full Stack Track."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900 leading-relaxed"
                />
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle size={16} weight="bold" />
                  {submitting ? 'Saving Session...' : 'Update Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
