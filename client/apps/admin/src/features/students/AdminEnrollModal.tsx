import { useState, useEffect, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '../../services/adminApi'
import { showToast } from '../../lib/toast'
import {
  X,
  UserPlus,
  GraduationCap,
  IdentificationCard,
  EnvelopeSimple,
  Phone,
} from '@phosphor-icons/react'

interface AdminEnrollModalProps {
  isOpen: boolean
  initialEmail?: string
  initialStudentName?: string
  initialPhone?: string
  onClose: () => void
  onSuccess: () => void
}

export function AdminEnrollModal({
  isOpen,
  initialEmail = '',
  initialStudentName = '',
  initialPhone = '',
  onClose,
  onSuccess,
}: AdminEnrollModalProps) {
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [studentName, setStudentName] = useState('')
  const [phone, setPhone] = useState('')
  const [courseId, setCourseId] = useState<number | ''>('')
  const [batchId, setBatchId] = useState<number | ''>('')
  const [enquiryId, setEnquiryId] = useState('')

  const coursesQuery = useQuery({
    queryKey: ['admin', 'courses'],
    queryFn: ({ signal }) => adminApi.listCourses(signal),
    enabled: isOpen,
  })

  const courses = (coursesQuery.data?.data ?? []).filter((c) => !c.isArchived)
  const loadingCourses = coursesQuery.isPending

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail)
      setStudentName(initialStudentName)
      setPhone(initialPhone)
      setCourseId('')
      setEnquiryId('')
    }
  }, [isOpen, initialEmail, initialStudentName, initialPhone])

  useEffect(() => {
    if (isOpen && !courseId && courses.length > 0) {
      setCourseId(courses[0].id)
    }
  }, [isOpen, courseId, courses])

  const enrollMutation = useMutation({
    mutationFn: (payload: {
      email: string
      courseId: number
      batchId?: number
      studentName?: string
      phone?: string
      enquiryId?: number
    }) => adminApi.enrollStudent(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'students'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'student'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })

      if (res.data?.isExistingActive) {
        showToast.info(
          `Student is already actively enrolled (Enrollment #${res.data.enrollment.id}).`
        )
      } else {
        showToast.success('Student successfully enrolled into the selected course!')
      }

      onSuccess()
      onClose()
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to complete administrative enrollment'
      showToast.error(msg)
    },
  })

  const submitting = enrollMutation.isPending

  if (!isOpen) return null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()

    if (!email.trim()) {
      showToast.error('Student email is required')
      return
    }
    if (!courseId) {
      showToast.error('Please select an active course to enroll')
      return
    }

    enrollMutation.mutate({
      email: email.trim().toLowerCase(),
      courseId: Number(courseId),
      batchId: batchId ? Number(batchId) : undefined,
      studentName: studentName.trim() || undefined,
      phone: phone.trim() || undefined,
      enquiryId: enquiryId.trim() ? parseInt(enquiryId.trim(), 10) : undefined,
    })
  }

  const selectedCourse = courses.find((c) => c.id === courseId)

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 font-inter">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
              <UserPlus size={20} weight="bold" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                Manual Enrollment Grant
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Concurrency-safe transactional enrollment with atomic enquiry reconciliation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Student Email Address *</label>
            <div className="relative">
              <EnvelopeSimple size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="learner@example.com"
                className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Student Full Name</label>
              <div className="relative">
                <IdentificationCard size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Contact Phone</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Select Target Course *</label>
            {loadingCourses ? (
              <div className="text-xs text-slate-400 py-2">Loading active courses...</div>
            ) : (
              <select
                required
                value={courseId}
                onChange={(e) => {
                  setCourseId(Number(e.target.value))
                  setBatchId('')
                }}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} (₹{c.price.toLocaleString('en-IN')}) — {c.category}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedCourse && (selectedCourse.deliveryMode || 'LIVE') === 'LIVE' && (selectedCourse.batches?.length || 0) > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Cohort Batch</label>
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value ? Number(e.target.value) : '')}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="">Auto-assign earliest open batch</option>
                {(selectedCourse.batches || []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.status} · {b.enrolledCount ?? 0}
                    {b.capacity ? `/${b.capacity}` : ''} seats)
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedCourse && (
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <GraduationCap size={16} className="text-blue-600" />
                <span className="font-semibold text-slate-700">{selectedCourse.category}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">{selectedCourse.duration}</span>
              </div>
              <span className="font-bold text-slate-900">
                ₹{selectedCourse.price.toLocaleString('en-IN')}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Linked Enquiry ID</label>
              <span className="text-[10px] text-slate-400">Optional</span>
            </div>
            <input
              type="number"
              value={enquiryId}
              onChange={(e) => setEnquiryId(e.target.value)}
              placeholder="e.g. 102 (will mark enquiry as ENROLLED atomically)"
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
            />
            <p className="text-[10px] text-slate-400 leading-normal">
              If linked, the counselor enquiry record will be transitioned to ENROLLED in the same transaction.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <UserPlus size={16} weight="bold" />
              {submitting ? 'Confirming Enrollment...' : 'Grant Enrollment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
