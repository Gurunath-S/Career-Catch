import { useState, useEffect, useMemo } from 'react'
import { adminApi } from '../../services/adminApi'
import { Enquiry, EnquiryStatus } from '@careercatch/shared-types'
import { AdminEnrollModal } from '../students/AdminEnrollModal'
import {
  EnvelopeSimple,
  Phone,
  CalendarBlank,
  Check,
  MagnifyingGlass,
  UserPlus,
  ArrowsClockwise,
  CheckCircle,
  WarningCircle,
  PencilSimple,
  Student,
  ChatCircleText,
  Buildings,
} from '@phosphor-icons/react'

export function EnquiriesList() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [notes, setNotes] = useState('')

  // Conversion Modal State
  const [enrollModalOpen, setEnrollModalOpen] = useState(false)
  const [candidateToConvert, setCandidateToConvert] = useState<{
    email: string
    name: string
    phone: string
    enquiryId?: number
  } | null>(null)

  // Feedback alerts
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchEnquiries = async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const res = await adminApi.listEnquiries({
        search: search.trim() || undefined,
        status: statusFilter,
      })
      setEnquiries(res.data)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load inquiries')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEnquiries()
  }, [statusFilter])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchEnquiries()
  }

  const handleStatusChange = async (id: number, newStatus: EnquiryStatus) => {
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await adminApi.updateEnquiryStatus(id, newStatus)
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status: newStatus } : e)))
      setSuccessMessage(`Enquiry #${id} status changed to ${newStatus}.`)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update enquiry status')
    }
  }

  const handleSaveNotes = async (id: number) => {
    setErrorMessage(null)
    try {
      await adminApi.updateEnquiryStatus(
        id,
        enquiries.find((e) => e.id === id)?.status || 'NEW',
        notes.trim() || undefined
      )
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, notes: notes.trim() } : e)))
      setEditingId(null)
      setSuccessMessage(`Counselor notes saved for Enquiry #${id}.`)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save counselor notes')
    }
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

  return (
    <div className="space-y-6 w-full min-w-0 font-inter">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 font-display">
              Admissions Inquiries & Conversion Pipeline
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
              Phase 5 Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review student inquiry forms, log counselor phone interactions, and advance conversion stages to active student enrollment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchEnquiries}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Inquiries"
          >
            <ArrowsClockwise size={16} />
          </button>
        </div>
      </div>

      {/* Operational Alerts */}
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
              ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Total Inquiries
          </span>
          <span className="text-xl font-bold text-slate-900 mt-1 block font-display">
            {stats.total}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('NEW')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'NEW'
              ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            New / Uncontacted
          </span>
          <span className="text-xl font-bold text-amber-900 mt-1 block font-display">
            {stats.newCount}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('CONTACTED')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'CONTACTED'
              ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">
            Active in Pipeline
          </span>
          <span className="text-xl font-bold text-blue-900 mt-1 block font-display">
            {stats.activePipeline}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('ENROLLED')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'ENROLLED'
              ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
            Converted & Enrolled
          </span>
          <span className="text-xl font-bold text-emerald-900 mt-1 block font-display">
            {stats.enrolledCount}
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
            placeholder="Search leads by candidate name, phone, email, college, course..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
          />
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['ALL', ...statuses].map((st) => (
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
          ))}
        </div>

        {search && (
          <button
            onClick={() => {
              setSearch('')
              fetchEnquiries()
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-2 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            Clear Search
          </button>
        )}
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
            <span>Loading admissions inquiries...</span>
          </div>
        ) : enquiries.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <EnvelopeSimple size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No matching inquiries found</span>
            <p className="text-[11px] text-slate-400">
              Inquiries submitted through course landing pages will populate in this queue.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {enquiries.map((enq) => {
              const isEnrolled = enq.status === 'ENROLLED'

              return (
                <div
                  key={enq.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          enq.status === 'NEW'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : enq.status === 'ENROLLED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : enq.status === 'NOT_INTERESTED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {enq.status}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{enq.fullName}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600 font-medium bg-slate-100 px-2 py-0.5 rounded">
                        {enq.course || 'General Counseling'}
                      </span>
                      {enq.source && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          via {enq.source}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap pt-0.5">
                      <a
                        href={`tel:${enq.phone}`}
                        className="flex items-center gap-1 text-slate-700 hover:text-blue-600 font-mono"
                      >
                        <Phone size={13} className="text-blue-600" />
                        <span>{enq.phone}</span>
                      </a>
                      <a
                        href={`mailto:${enq.email}`}
                        className="flex items-center gap-1 text-slate-700 hover:text-blue-600 font-mono"
                      >
                        <EnvelopeSimple size={13} className="text-blue-600" />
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
                      <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 max-w-2xl leading-relaxed">
                        &ldquo;{enq.message}&rdquo;
                      </p>
                    )}

                    {/* Counselor Remarks Inline Log */}
                    {editingId === enq.id ? (
                      <div className="flex items-center gap-2 pt-1 max-w-xl">
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Log counselor follow-up conversation notes..."
                          className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <button
                          onClick={() => handleSaveNotes(enq.id)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <Check size={14} /> Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer"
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
                        className="text-[11px] text-slate-600 cursor-pointer hover:text-blue-600 flex items-center gap-1.5 pt-0.5"
                        title="Click to edit counselor remarks"
                      >
                        <PencilSimple size={12} className="text-slate-400" />
                        <span className="font-semibold text-slate-700">Remarks:</span>
                        <span className="italic">{enq.notes}</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingId(enq.id)
                          setNotes('')
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer pt-0.5"
                      >
                        + Add counselor remarks
                      </button>
                    )}
                  </div>

                  {/* Actions & Conversion */}
                  <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
                    {!isEnrolled ? (
                      <button
                        onClick={() => handleOpenConvert(enq)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
                        title="Convert inquiry to active student enrollment"
                      >
                        <UserPlus size={15} weight="bold" />
                        <span>Convert to Enrollment</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                        <CheckCircle size={15} weight="bold" />
                        <span>Enrolled Student</span>
                      </span>
                    )}

                    {/* Status Dropdown */}
                    <select
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq.id, e.target.value as EnquiryStatus)}
                      className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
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
      </div>

      {/* Manual Enrollment Conversion Modal */}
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
            setSuccessMessage(
              `Candidate "${candidateToConvert.name}" successfully converted and enrolled into course!`
            )
          }}
        />
      )}
    </div>
  )
}
