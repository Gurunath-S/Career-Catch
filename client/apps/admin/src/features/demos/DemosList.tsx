import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { DemoRequest, DemoRequestStatus } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import { showToast } from '../../lib/toast'
import {
  AdminCard,
  AdminSubCard,
  KeyValueRow,
  StatusBadge,
  DetailActionBar,
  DetailFooterBar,
} from '../../components/ui/AdminPrimitives'
import {
  CalendarCheck,
  MagnifyingGlass,
  ArrowsClockwise,
  CheckCircle,
  VideoCamera,
  X,
  PencilSimple,
  Check,
  UserCircleCheck,
  Eye,
} from '@phosphor-icons/react'

type DemoStatusFilter = 'ALL' | DemoRequestStatus

interface DemosListProps {
  onHeaderTitleChange?: (title: string | null) => void
}

export function DemosList({ onHeaderTitleChange }: DemosListProps) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DemoStatusFilter>('ALL')

  // Detail page + coordination modal state
  const [viewingDemo, setViewingDemo] = useState<DemoRequest | null>(null)
  const [selectedDemo, setSelectedDemo] = useState<DemoRequest | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [assignedTo, setAssignedTo] = useState('')
  const [targetStatus, setTargetStatus] = useState<DemoRequestStatus>('SCHEDULED')
  const [counselorNotes, setCounselorNotes] = useState('')

  const demosQuery = useQuery({
    queryKey: ['admin', 'demos', { search: submittedSearch, status: statusFilter }],
    queryFn: ({ signal }) =>
      adminApi.listDemos(
        {
          search: submittedSearch || undefined,
          status: statusFilter,
        },
        signal
      ),
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    if (demosQuery.error) {
      const msg =
        demosQuery.error instanceof Error
          ? demosQuery.error.message
          : 'Failed to load demo requests'
      showToast.error(msg)
    }
  }, [demosQuery.error])

  const demos = demosQuery.data?.data ?? []
  const loading = demosQuery.isPending

  const fetchDemos = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'demos'] })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
  }

  useEffect(() => {
    if (viewingDemo) {
      onHeaderTitleChange?.('View Demo Request')
    } else {
      onHeaderTitleChange?.(null)
    }
    return () => {
      onHeaderTitleChange?.(null)
    }
  }, [viewingDemo, onHeaderTitleChange])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = search.trim()
    if (trimmed === submittedSearch) {
      fetchDemos()
    } else {
      setSubmittedSearch(trimmed)
    }
  }

  const handleOpenCoordinate = (demo: DemoRequest) => {
    setSelectedDemo(demo)
    setAssignedTo(demo.assignedTo || 'Admissions Counselor')
    setTargetStatus(demo.status || 'SCHEDULED')
    setCounselorNotes(demo.notes || '')
    setModalOpen(true)
  }

  const coordinateMutation = useMutation({
    mutationFn: ({
      demo,
      payload,
    }: {
      demo: DemoRequest
      payload: { status: DemoRequestStatus; notes?: string; assignedTo?: string }
    }) => adminApi.updateDemoStatus(demo.id, payload),
    onSuccess: (updated, { demo, payload }) => {
      if (viewingDemo?.id === demo.id) {
        setViewingDemo(updated)
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'demos'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(
        `Demo session #${demo.id} for "${demo.fullName}" updated to ${payload.status}.`
      )
      setModalOpen(false)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update demo booking'
      showToast.error(msg)
    },
  })

  const quickStatusMutation = useMutation({
    mutationFn: ({ demo, nextStatus }: { demo: DemoRequest; nextStatus: DemoRequestStatus }) =>
      adminApi.updateDemoStatus(demo.id, {
        status: nextStatus,
        notes: demo.notes || undefined,
        assignedTo: demo.assignedTo || undefined,
      }),
    onSuccess: (updated, { demo, nextStatus }) => {
      if (viewingDemo?.id === demo.id) {
        setViewingDemo(updated)
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'demos'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(`Demo #${demo.id} marked as ${nextStatus}.`)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update demo status'
      showToast.error(msg)
    },
  })

  const submitting = coordinateMutation.isPending

  const handleSaveCoordination = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDemo) return

    coordinateMutation.mutate({
      demo: selectedDemo,
      payload: {
        status: targetStatus,
        notes: counselorNotes.trim() || undefined,
        assignedTo: assignedTo.trim() || undefined,
      },
    })
  }

  const handleQuickStatus = (demo: DemoRequest, nextStatus: DemoRequestStatus) => {
    quickStatusMutation.mutate({ demo, nextStatus })
  }

  const stats = useMemo(() => {
    const total = demos.length
    const pending = demos.filter((d) => d.status === 'PENDING').length
    const scheduled = demos.filter((d) => d.status === 'SCHEDULED').length
    const completed = demos.filter((d) => d.status === 'COMPLETED').length
    return { total, pending, scheduled, completed }
  }, [demos])

  const coordinateModal = modalOpen && selectedDemo && (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1677FF] flex items-center justify-center text-white shadow-xs">
              <VideoCamera size={18} weight="bold" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">
                Coordinate 1-on-1 Demo Session
              </h2>
              <p className="text-[11px] text-slate-400">
                Learner: {selectedDemo.fullName} ({selectedDemo.email})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <form onSubmit={handleSaveCoordination} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Coordination Status *</label>
            <select
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as DemoRequestStatus)}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 cursor-pointer"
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
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 font-medium text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Meeting Link / Counseling Notes
            </label>
            <textarea
              rows={4}
              value={counselorNotes}
              onChange={(e) => setCounselorNotes(e.target.value)}
              placeholder="e.g. Google Meet: meet.google.com/abc-defg-hij"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 font-medium text-slate-900 leading-relaxed"
            />
          </div>

          <div className="pt-3 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3.5 py-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1677FF] hover:bg-[#0F62E6] px-4 py-2 rounded-xl transition-colors shadow-sm shadow-[#1677FF]/25 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle size={15} weight="bold" />
              <span>{submitting ? 'Saving Session...' : 'Update Session'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  // Full-Page Bento Detail View matching screenshot's View Appointment
  if (viewingDemo) {
    return (
      <div className="space-y-5 w-full min-w-0">
        <DetailActionBar
          status={viewingDemo.status}
          actions={
            <>
              <button
                type="button"
                onClick={() => handleOpenCoordinate(viewingDemo)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 text-[#1677FF] text-xs font-semibold transition-colors cursor-pointer"
              >
                <PencilSimple size={14} weight="bold" />
                <span>Edit Session</span>
              </button>

              {viewingDemo.status !== 'COMPLETED' && (
                <button
                  type="button"
                  onClick={() => handleQuickStatus(viewingDemo, 'COMPLETED')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Check size={14} weight="bold" />
                  <span>Mark Completed</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setViewingDemo(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
              >
                <X size={14} weight="bold" />
                <span>Close</span>
              </button>
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <AdminCard title="Session Summary">
                <KeyValueRow label="Demo ID" value={`DEM-${viewingDemo.id}`} />
                <KeyValueRow
                  label="Track"
                  value={viewingDemo.courseInterest || 'Career Counseling'}
                />
                <KeyValueRow
                  label="Counselor"
                  value={viewingDemo.assignedTo || 'Unassigned'}
                />
                <KeyValueRow
                  label="Preferred Date"
                  value={
                    viewingDemo.preferredDate
                      ? new Date(viewingDemo.preferredDate).toLocaleDateString()
                      : 'Immediate Slot'
                  }
                />
                <KeyValueRow
                  label="Time"
                  value={viewingDemo.preferredTime || 'Flexible Timing'}
                />
                <KeyValueRow label="Format" value="1-on-1 Live Video" />
              </AdminCard>

              <AdminCard title="Learner Snapshot">
                <div className="flex flex-col justify-between h-full gap-4">
                  <div className="space-y-0.5">
                    <KeyValueRow label="Name" value={viewingDemo.fullName} />
                    <KeyValueRow label="Email" value={viewingDemo.email} />
                    <KeyValueRow label="Phone" value={viewingDemo.phone} />
                    <KeyValueRow
                      label="College"
                      value={viewingDemo.college || 'Not specified'}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenCoordinate(viewingDemo)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold shadow-sm shadow-[#1677FF]/25 transition-all cursor-pointer"
                  >
                    Coordinate Session
                  </button>
                </div>
              </AdminCard>

              <AdminCard title="Session Timeline">
                <div className="space-y-3.5 text-[13px]">
                  <div>
                    <div className="text-slate-400 text-xs">Requested</div>
                    <div className="text-emerald-600 font-semibold mt-0.5">
                      {new Date(viewingDemo.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-xs">Counselor Assigned</div>
                    <div
                      className={`font-semibold mt-0.5 ${viewingDemo.assignedTo ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                    >
                      {viewingDemo.assignedTo || 'Pending'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-xs">Session Scheduled</div>
                    <div
                      className={`font-semibold mt-0.5 ${viewingDemo.status === 'SCHEDULED' || viewingDemo.status === 'COMPLETED'
                        ? 'text-emerald-600'
                        : 'text-amber-500'
                        }`}
                    >
                      {viewingDemo.status === 'SCHEDULED' || viewingDemo.status === 'COMPLETED'
                        ? 'Confirmed'
                        : 'Pending'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-xs">Completed</div>
                    <div
                      className={`font-semibold mt-0.5 ${viewingDemo.status === 'COMPLETED' ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                    >
                      {viewingDemo.status === 'COMPLETED' ? 'Completed' : 'Pending'}
                    </div>
                  </div>
                </div>
              </AdminCard>
            </div>

            <AdminCard title="Learner Message & Counselor Notes">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AdminSubCard>
                  <span className="text-[11px] text-slate-400 block">Learner Request Note</span>
                  <h4 className="text-[14px] font-bold text-slate-900 mt-1">
                    {viewingDemo.courseInterest || 'Demo Inquiry'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {viewingDemo.message || 'No additional notes shared by the learner.'}
                  </p>
                </AdminSubCard>

                <AdminSubCard>
                  <span className="text-[11px] text-slate-400 block">
                    Meeting Link & Evaluation
                  </span>
                  <h4 className="text-[14px] font-bold text-slate-900 mt-1">
                    {viewingDemo.assignedTo || 'Counseling Team'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                    {viewingDemo.notes || 'No meeting link or evaluation notes saved yet.'}
                  </p>
                </AdminSubCard>
              </div>
            </AdminCard>
          </div>

          <AdminCard className="lg:col-span-4" title="Coordination Snapshot">
            <div className="space-y-3.5">
              <AdminSubCard title="Session Status">
                <KeyValueRow label="Current State" value={<StatusBadge status={viewingDemo.status} />} />
                <KeyValueRow
                  label="Counselor"
                  value={viewingDemo.assignedTo || 'Unassigned'}
                />
                <KeyValueRow
                  label="Slot"
                  value={viewingDemo.preferredTime || 'Flexible'}
                />
              </AdminSubCard>
              <AdminSubCard title="Quick Actions">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleOpenCoordinate(viewingDemo)}
                    className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 hover:border-blue-200 text-xs font-semibold text-[#1677FF] cursor-pointer"
                  >
                    Assign Counselor & Meeting Link
                  </button>
                  {viewingDemo.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(viewingDemo, 'CANCELLED')}
                      className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-600 cursor-pointer"
                    >
                      Cancel Demo Request
                    </button>
                  )}
                </div>
              </AdminSubCard>
            </div>
          </AdminCard>
        </div>

        <DetailFooterBar
          metaText={`Requested on: ${new Date(viewingDemo.createdAt).toLocaleString()}`}
          backLabel="Back to Demos"
          onBack={() => setViewingDemo(null)}
        />

        {coordinateModal}
      </div>
    )
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Coordinate 1-on-1 counseling sessions, assign meeting links, and record evaluation notes.
        </p>

        <button
          type="button"
          onClick={fetchDemos}
          className="p-2 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
          title="Refresh Demos"
        >
          <ArrowsClockwise size={16} />
        </button>
      </div>

      {/* Status Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {[
          { key: 'ALL' as DemoStatusFilter, label: 'All Sessions', value: stats.total },
          {
            key: 'PENDING' as DemoStatusFilter,
            label: 'Pending Action',
            value: stats.pending,
            dot: 'bg-amber-400',
          },
          {
            key: 'SCHEDULED' as DemoStatusFilter,
            label: 'Scheduled',
            value: stats.scheduled,
            dot: 'bg-[#1677FF]',
          },
          {
            key: 'COMPLETED' as DemoStatusFilter,
            label: 'Completed',
            value: stats.completed,
            dot: 'bg-emerald-500',
          },
        ].map((card) => {
          const active = statusFilter === card.key
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter(card.key)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${active
                ? 'bg-blue-50/70 border-[#1677FF]/40 ring-1 ring-[#1677FF]/20 shadow-2xs'
                : 'bg-white border-slate-200/75 hover:border-slate-300 shadow-[0_1px_3px_rgba(15,23,42,0.03)]'
                }`}
            >
              <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                {card.dot && <span className={`w-1.5 h-1.5 rounded-full ${card.dot}`} />}
                {card.label}
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1.5 block tabular-nums">
                {card.value}
              </span>
            </button>
          )
        })}
      </div>

      {/* Filter & Search Bar */}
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
              placeholder="Search demo requests by learner name, email, phone, college, course..."
              className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900"
            />
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {(['ALL', 'PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED'] as DemoStatusFilter[]).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${statusFilter === st
                    ? 'bg-[#1677FF] text-white border-[#1677FF]'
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
              type="button"
              onClick={() => {
                setSearch('')
                setSubmittedSearch('')
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2.5 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </AdminCard>

      {/* Demos Table */}
      <AdminCard className="overflow-hidden" bodyClassName="p-0">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
            <span>Loading academic demo requests...</span>
          </div>
        ) : demos.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <CalendarCheck size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No demo requests found</span>
            <p className="text-[11px] text-slate-400">
              Requests submitted through the 1-on-1 booking portal will populate here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-semibold text-slate-400">
                <tr>
                  <th className="py-3.5 px-5">Learner Info</th>
                  <th className="py-3.5 px-4">Course Interest</th>
                  <th className="py-3.5 px-4">Preferred Slot</th>
                  <th className="py-3.5 px-4">Counselor</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {demos.map((demo) => (
                  <tr key={demo.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => setViewingDemo(demo)}
                        className="font-bold text-slate-900 hover:text-[#1677FF] block text-left cursor-pointer"
                      >
                        {demo.fullName}
                      </button>
                      <span className="text-[11px] text-slate-400 block">{demo.email}</span>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                        <span>{demo.phone}</span>
                        {demo.college && <span>· {demo.college}</span>}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800 block">
                        {demo.courseInterest || 'General Career Counseling'}
                      </span>
                      {demo.message && (
                        <p className="text-[11px] text-slate-400 italic mt-0.5 line-clamp-1">
                          &ldquo;{demo.message}&rdquo;
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-800 block">
                        {demo.preferredDate
                          ? new Date(demo.preferredDate).toLocaleDateString()
                          : 'Immediate Slot'}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {demo.preferredTime || 'Flexible Timing'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <UserCircleCheck size={14} className="text-[#1677FF]" />
                        {demo.assignedTo || 'Unassigned'}
                      </span>
                      {demo.notes && (
                        <span className="text-[10px] text-slate-400 block truncate max-w-xs mt-0.5">
                          {demo.notes}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <StatusBadge status={demo.status} />
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingDemo(demo)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenCoordinate(demo)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <PencilSimple size={13} />
                          <span>Coordinate</span>
                        </button>

                        {demo.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() => handleQuickStatus(demo, 'COMPLETED')}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                            title="Mark Completed"
                          >
                            <Check size={14} weight="bold" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {coordinateModal}
    </div>
  )
}
