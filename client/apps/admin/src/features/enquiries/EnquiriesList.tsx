import { useState, useEffect, useMemo, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { adminApi } from '../../services/adminApi'
import { Enquiry, EnquiryStatus } from '@careercatch/shared-types'
import { AdminEnrollModal } from '../students/AdminEnrollModal'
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
  EnvelopeSimple,
  Phone,
  CalendarBlank,
  Check,
  MagnifyingGlass,
  UserPlus,
  ArrowsClockwise,
  CheckCircle,
  PencilSimple,
  Buildings,
  Eye,
  X,
} from '@phosphor-icons/react'

interface EnquiriesListProps {
  onHeaderTitleChange?: (title: string | null) => void
}

export function EnquiriesList({ onHeaderTitleChange }: EnquiriesListProps) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null)

  const [enrollModalOpen, setEnrollModalOpen] = useState(false)
  const [candidateToConvert, setCandidateToConvert] = useState<{
    email: string
    name: string
    phone: string
    enquiryId?: number
  } | null>(null)

  const enquiriesQuery = useQuery({
    queryKey: ['admin', 'enquiries', { search: submittedSearch, status: statusFilter }],
    queryFn: ({ signal }) =>
      adminApi.listEnquiries(
        {
          search: submittedSearch || undefined,
          status: statusFilter,
        },
        signal
      ),
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    if (enquiriesQuery.error) {
      const msg =
        enquiriesQuery.error instanceof Error
          ? enquiriesQuery.error.message
          : 'Failed to load inquiries'
      showToast.error(msg)
    }
  }, [enquiriesQuery.error])

  const enquiries = enquiriesQuery.data?.data ?? []
  const loading = enquiriesQuery.isPending

  const fetchEnquiries = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
  }

  useEffect(() => {
    if (selectedEnquiry) {
      onHeaderTitleChange?.('View Inquiry')
    } else {
      onHeaderTitleChange?.(null)
    }
    return () => {
      onHeaderTitleChange?.(null)
    }
  }, [selectedEnquiry, onHeaderTitleChange])

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = search.trim()
    if (trimmed === submittedSearch) {
      fetchEnquiries()
    } else {
      setSubmittedSearch(trimmed)
    }
  }

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, newStatus }: { id: number; newStatus: EnquiryStatus }) =>
      adminApi.updateEnquiryStatus(id, newStatus),
    onSuccess: (_data, { id, newStatus }) => {
      if (selectedEnquiry?.id === id) {
        setSelectedEnquiry((prev) => (prev ? { ...prev, status: newStatus } : null))
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(`Enquiry #${id} status changed to ${newStatus}.`)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update enquiry status'
      showToast.error(msg)
    },
  })

  const saveNotesMutation = useMutation({
    mutationFn: ({
      id,
      currentStatus,
      trimmedNotes,
    }: {
      id: number
      currentStatus: EnquiryStatus
      trimmedNotes: string
    }) => adminApi.updateEnquiryStatus(id, currentStatus, trimmedNotes || undefined),
    onSuccess: (_data, { id, trimmedNotes }) => {
      if (selectedEnquiry?.id === id) {
        setSelectedEnquiry((prev) => (prev ? { ...prev, notes: trimmedNotes } : null))
      }
      setEditingId(null)
      queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(`Counselor notes saved for Enquiry #${id}.`)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to save counselor notes'
      showToast.error(msg)
    },
  })

  const handleStatusChange = (id: number, newStatus: EnquiryStatus) => {
    updateStatusMutation.mutate({ id, newStatus })
  }

  const handleSaveNotes = (id: number) => {
    const currentStatus =
      enquiries.find((e) => e.id === id)?.status || selectedEnquiry?.status || 'NEW'
    saveNotesMutation.mutate({ id, currentStatus, trimmedNotes: notes.trim() })
  }

  const handleOpenConvert = (enq: Enquiry) => {
    setCandidateToConvert({
      email: enq.email,
      name: enq.fullName,
      phone: enq.phone,
      enquiryId: enq.id,
    })
    setEnrollModalOpen(true)
  }

  const statuses: EnquiryStatus[] = [
    'NEW',
    'CONTACTED',
    'INTERESTED',
    'FOLLOW_UP',
    'ENROLLED',
    'NOT_INTERESTED',
  ]

  const stats = useMemo(() => {
    const total = enquiries.length
    const newCount = enquiries.filter((e) => e.status === 'NEW').length
    const activePipeline = enquiries.filter(
      (e) => e.status === 'CONTACTED' || e.status === 'INTERESTED' || e.status === 'FOLLOW_UP'
    ).length
    const enrolledCount = enquiries.filter((e) => e.status === 'ENROLLED').length
    return { total, newCount, activePipeline, enrolledCount }
  }, [enquiries])

  // Full-page Bento Detail View for an Inquiry
  if (selectedEnquiry) {
    const isEnrolled = selectedEnquiry.status === 'ENROLLED'

    return (
      <div className="space-y-5 w-full min-w-0">
        <DetailActionBar
          status={selectedEnquiry.status}
          actions={
            <>
              {!isEnrolled && (
                <button
                  type="button"
                  onClick={() => handleOpenConvert(selectedEnquiry)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 text-[#1677FF] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <UserPlus size={14} weight="bold" />
                  <span>Convert to Enrollment</span>
                </button>
              )}

              <select
                value={selectedEnquiry.status}
                onChange={(e) =>
                  handleStatusChange(selectedEnquiry.id, e.target.value as EnquiryStatus)
                }
                className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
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
              <AdminCard title="Inquiry Summary">
                <KeyValueRow label="Inquiry ID" value={`INQ-${selectedEnquiry.id}`} />
                <KeyValueRow
                  label="Course Interest"
                  value={selectedEnquiry.course || 'General Counseling'}
                />
                <KeyValueRow label="Source" value={selectedEnquiry.source || 'Website'} />
                <KeyValueRow
                  label="Submitted"
                  value={new Date(selectedEnquiry.createdAt).toLocaleDateString()}
                />
              </AdminCard>

              <AdminCard title="Candidate Snapshot">
                <div className="flex flex-col justify-between h-full gap-4">
                  <div className="space-y-0.5">
                    <KeyValueRow label="Name" value={selectedEnquiry.fullName} />
                    <KeyValueRow label="Email" value={selectedEnquiry.email} />
                    <KeyValueRow label="Phone" value={selectedEnquiry.phone} />
                    <KeyValueRow
                      label="College"
                      value={selectedEnquiry.college || 'Not specified'}
                    />
                  </div>
                  {!isEnrolled && (
                    <button
                      type="button"
                      onClick={() => handleOpenConvert(selectedEnquiry)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold shadow-sm shadow-[#1677FF]/25 transition-all cursor-pointer"
                    >
                      Enroll Candidate
                    </button>
                  )}
                </div>
              </AdminCard>

              <AdminCard title="Conversion Timeline">
                <div className="space-y-3.5 text-[13px]">
                  <div>
                    <div className="text-slate-400 text-xs">Inquiry Received</div>
                    <div className="text-emerald-600 font-semibold mt-0.5">
                      {new Date(selectedEnquiry.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-xs">Counselor Contact</div>
                    <div
                      className={`font-semibold mt-0.5 ${selectedEnquiry.status !== 'NEW' ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                    >
                      {selectedEnquiry.status !== 'NEW' ? 'Contacted' : 'Pending'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-xs">Enrollment Status</div>
                    <div
                      className={`font-semibold mt-0.5 ${isEnrolled ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                    >
                      {isEnrolled ? 'Enrolled' : 'In Pipeline'}
                    </div>
                  </div>
                </div>
              </AdminCard>
            </div>

            <AdminCard title="Candidate Message & Counselor Notes">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AdminSubCard>
                  <span className="text-[11px] text-slate-400 block">Submitted Message</span>
                  <h4 className="text-[14px] font-bold text-slate-900 mt-1">
                    {selectedEnquiry.course || 'Program Inquiry'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {selectedEnquiry.message || 'No additional message provided.'}
                  </p>
                </AdminSubCard>

                <AdminSubCard>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Counselor Remarks</span>
                    {editingId !== selectedEnquiry.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(selectedEnquiry.id)
                          setNotes(selectedEnquiry.notes || '')
                        }}
                        className="text-xs font-semibold text-[#1677FF] hover:underline cursor-pointer"
                      >
                        {selectedEnquiry.notes ? 'Edit' : 'Add Note'}
                      </button>
                    )}
                  </div>

                  {editingId === selectedEnquiry.id ? (
                    <div className="mt-2 space-y-2">
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Log counselor follow-up notes..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveNotes(selectedEnquiry.id)}
                          className="px-3 py-1.5 bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-200/60 rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {selectedEnquiry.notes || 'No counselor remarks recorded yet.'}
                    </p>
                  )}
                </AdminSubCard>
              </div>
            </AdminCard>
          </div>

          <AdminCard className="lg:col-span-4" title="Pipeline Snapshot">
            <div className="space-y-3.5">
              <AdminSubCard title="Stage Summary">
                <KeyValueRow
                  label="Current Stage"
                  value={<StatusBadge status={selectedEnquiry.status} />}
                />
                <KeyValueRow label="Channel" value={selectedEnquiry.source || 'Web Form'} />
                <KeyValueRow
                  label="Target Track"
                  value={selectedEnquiry.course || 'General'}
                />
              </AdminSubCard>
              <AdminSubCard title="Quick Actions">
                <div className="flex flex-col gap-2">
                  <a
                    href={`tel:${selectedEnquiry.phone}`}
                    className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 hover:border-blue-200 text-xs font-semibold text-slate-700 flex items-center justify-center gap-2"
                  >
                    <Phone size={14} className="text-[#1677FF]" />
                    <span>Call {selectedEnquiry.phone}</span>
                  </a>
                  <a
                    href={`mailto:${selectedEnquiry.email}`}
                    className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 hover:border-blue-200 text-xs font-semibold text-slate-700 flex items-center justify-center gap-2"
                  >
                    <EnvelopeSimple size={14} className="text-[#1677FF]" />
                    <span>Email Candidate</span>
                  </a>
                </div>
              </AdminSubCard>
            </div>
          </AdminCard>
        </div>

        <DetailFooterBar
          metaText={`Submitted: ${new Date(selectedEnquiry.createdAt).toLocaleString()}`}
          backLabel="Back to Inquiries"
          onBack={() => setSelectedEnquiry(null)}
        />

        {candidateToConvert && (
          <AdminEnrollModal
            isOpen={enrollModalOpen}
            initialEmail={candidateToConvert.email}
            initialStudentName={candidateToConvert.name}
            initialPhone={candidateToConvert.phone}
            onClose={() => {
              setEnrollModalOpen(false)
              setCandidateToConvert(null)
            }}
            onSuccess={() => {
              fetchEnquiries()
            }}
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Review inquiry forms, log counselor notes, and advance stages to student enrollment.
        </p>

        <button
          type="button"
          onClick={fetchEnquiries}
          className="p-2 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
          title="Refresh Inquiries"
        >
          <ArrowsClockwise size={16} />
        </button>
      </div>

      {/* Status Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {[
          { key: 'ALL', label: 'Total Inquiries', value: stats.total },
          { key: 'NEW', label: 'New / Uncontacted', value: stats.newCount, dot: 'bg-amber-400' },
          {
            key: 'CONTACTED',
            label: 'Active Pipeline',
            value: stats.activePipeline,
            dot: 'bg-[#1677FF]',
          },
          { key: 'ENROLLED', label: 'Enrolled', value: stats.enrolledCount, dot: 'bg-emerald-500' },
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
              placeholder="Search leads by candidate name, phone, email, college, course..."
              className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900"
            />
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {['ALL', ...statuses].map((st) => (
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
            ))}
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

      {/* Leads List */}
      <AdminCard className="overflow-hidden" bodyClassName="p-0">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
            <span>Loading admissions inquiries...</span>
          </div>
        ) : enquiries.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <EnvelopeSimple size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No matching inquiries found</span>
            <p className="text-[11px] text-slate-400">
              Inquiries submitted through course pages will populate here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {enquiries.map((enq) => {
              const isEnrolled = enq.status === 'ENROLLED'

              return (
                <div
                  key={enq.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <StatusBadge status={enq.status} />
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiry(enq)}
                        className="text-[14px] font-bold text-slate-900 hover:text-[#1677FF] cursor-pointer text-left"
                      >
                        {enq.fullName}
                      </button>
                      <span className="text-xs text-slate-600 font-medium bg-slate-100 px-2.5 py-0.5 rounded-lg">
                        {enq.course || 'General Counseling'}
                      </span>
                      {enq.source && (
                        <span className="text-[11px] text-slate-400">via {enq.source}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                      <a
                        href={`tel:${enq.phone}`}
                        className="flex items-center gap-1.5 text-slate-700 hover:text-[#1677FF]"
                      >
                        <Phone size={13} className="text-[#1677FF]" />
                        <span>{enq.phone}</span>
                      </a>
                      <a
                        href={`mailto:${enq.email}`}
                        className="flex items-center gap-1.5 text-slate-700 hover:text-[#1677FF]"
                      >
                        <EnvelopeSimple size={13} className="text-[#1677FF]" />
                        <span>{enq.email}</span>
                      </a>
                      {enq.college && (
                        <span className="flex items-center gap-1 text-slate-500">
                          <Buildings size={13} />
                          <span>{enq.college}</span>
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-slate-400 text-[11px]">
                        <CalendarBlank size={13} />
                        <span>{new Date(enq.createdAt).toLocaleDateString()}</span>
                      </span>
                    </div>

                    {enq.message && (
                      <p className="text-xs text-slate-600 bg-slate-50/90 p-3 rounded-xl border border-slate-200/60 max-w-2xl leading-relaxed">
                        &ldquo;{enq.message}&rdquo;
                      </p>
                    )}

                    {editingId === enq.id ? (
                      <div className="flex items-center gap-2 pt-1 max-w-xl">
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Log counselor follow-up conversation notes..."
                          className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveNotes(enq.id)}
                          className="px-3 py-2 bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <Check size={14} /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-2 text-xs text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : enq.notes ? (
                      <div
                        onClick={() => {
                          setEditingId(enq.id)
                          setNotes(enq.notes || '')
                        }}
                        className="text-[11px] text-slate-600 cursor-pointer hover:text-[#1677FF] flex items-center gap-1.5 pt-0.5"
                        title="Click to edit counselor remarks"
                      >
                        <PencilSimple size={12} className="text-slate-400" />
                        <span className="font-semibold text-slate-700">Remarks:</span>
                        <span className="italic">{enq.notes}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(enq.id)
                          setNotes('')
                        }}
                        className="text-[11px] font-semibold text-[#1677FF] hover:underline cursor-pointer pt-0.5"
                      >
                        + Add counselor remarks
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
                    <button
                      type="button"
                      onClick={() => setSelectedEnquiry(enq)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <Eye size={14} />
                      <span>View</span>
                    </button>

                    {!isEnrolled ? (
                      <button
                        type="button"
                        onClick={() => handleOpenConvert(enq)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        <UserPlus size={14} weight="bold" />
                        <span>Enroll</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-3 py-2 rounded-xl">
                        <CheckCircle size={14} weight="bold" />
                        <span>Enrolled</span>
                      </span>
                    )}

                    <select
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq.id, e.target.value as EnquiryStatus)}
                      className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </AdminCard>

      {candidateToConvert && (
        <AdminEnrollModal
          isOpen={enrollModalOpen}
          initialEmail={candidateToConvert.email}
          initialStudentName={candidateToConvert.name}
          initialPhone={candidateToConvert.phone}
          onClose={() => {
            setEnrollModalOpen(false)
            setCandidateToConvert(null)
          }}
          onSuccess={() => {
            fetchEnquiries()
          }}
        />
      )}
    </div>
  )
}
