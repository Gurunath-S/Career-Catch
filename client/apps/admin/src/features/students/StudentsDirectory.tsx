import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { adminApi } from '../../services/adminApi'
import { StudentDetailView } from './StudentDetailView'
import { AdminEnrollModal } from './AdminEnrollModal'
import { showToast } from '../../lib/toast'
import {
  AdminCard,
  StatusBadge,
} from '../../components/ui/AdminPrimitives'
import {
  Users,
  MagnifyingGlass,
  UserPlus,
  ArrowsClockwise,
  Eye,
  BookOpen,
  CalendarCheck,
  Phone,
  Check,
  X,
} from '@phosphor-icons/react'

type ViewMode = 'students' | 'enrollments'
type EnrollmentFilter = 'ALL' | 'CONFIRMED' | 'COMPLETED' | 'PENDING' | 'CANCELLED' | 'REFUNDED'

interface StudentsDirectoryProps {
  onHeaderTitleChange?: (title: string | null) => void
}

export function StudentsDirectory({ onHeaderTitleChange }: StudentsDirectoryProps) {
  const queryClient = useQueryClient()
  const [viewMode, setViewMode] = useState<ViewMode>('students')
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState<EnrollmentFilter>('ALL')

  // Full-page detail state & Enrollment modal
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [enrollModalOpen, setEnrollModalOpen] = useState(false)
  const [prefillEnrollData, setPrefillEnrollData] = useState<{ email: string; name: string }>({
    email: '',
    name: '',
  })

  const studentsQuery = useQuery({
    queryKey: ['admin', 'students', { search: submittedSearch }],
    queryFn: ({ signal }) =>
      adminApi.listStudents({ search: submittedSearch || undefined }, signal),
    enabled: viewMode === 'students',
    placeholderData: keepPreviousData,
  })

  const enrollmentsQuery = useQuery({
    queryKey: [
      'admin',
      'enrollments',
      { search: submittedSearch, status: enrollmentStatusFilter },
    ],
    queryFn: ({ signal }) =>
      adminApi.listEnrollments(
        {
          search: submittedSearch || undefined,
          status: enrollmentStatusFilter,
        },
        signal
      ),
    enabled: viewMode === 'enrollments',
    placeholderData: keepPreviousData,
  })

  const activeError = viewMode === 'students' ? studentsQuery.error : enrollmentsQuery.error

  useEffect(() => {
    if (activeError) {
      const msg = activeError instanceof Error ? activeError.message : 'Failed to load data'
      showToast.error(msg)
    }
  }, [activeError])

  const students = studentsQuery.data?.data ?? []
  const enrollments = enrollmentsQuery.data?.data ?? []
  const loading =
    viewMode === 'students' ? studentsQuery.isPending : enrollmentsQuery.isPending

  const fetchData = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'students'] })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'student'] })
  }

  const updateStatusMutation = useMutation({
    mutationFn: ({ enrollmentId, nextStatus }: { enrollmentId: number; nextStatus: string }) =>
      adminApi.updateEnrollmentStatus(enrollmentId, nextStatus),
    onSuccess: (_updated, { enrollmentId, nextStatus }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'students'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'student'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(`Enrollment #${enrollmentId} status updated to ${nextStatus}.`)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update enrollment status'
      showToast.error(msg)
    },
  })

  useEffect(() => {
    if (selectedStudentId) {
      onHeaderTitleChange?.('View Student Profile')
    } else {
      onHeaderTitleChange?.(null)
    }
    return () => {
      onHeaderTitleChange?.(null)
    }
  }, [selectedStudentId, onHeaderTitleChange])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = search.trim()
    if (trimmed === submittedSearch) {
      fetchData()
    } else {
      setSubmittedSearch(trimmed)
    }
  }

  const handleOpenEnrollModal = (email = '', name = '') => {
    setPrefillEnrollData({ email, name })
    setEnrollModalOpen(true)
  }

  const handleUpdateStatus = (enrollmentId: number, nextStatus: string) => {
    updateStatusMutation.mutate({ enrollmentId, nextStatus })
  }

  // Render full-page Bento student detail view when a student is selected
  if (selectedStudentId) {
    return (
      <>
        <StudentDetailView
          studentId={selectedStudentId}
          onBack={() => setSelectedStudentId(null)}
          onEnrollCourse={(email, name) => handleOpenEnrollModal(email, name)}
        />
        <AdminEnrollModal
          isOpen={enrollModalOpen}
          initialEmail={prefillEnrollData.email}
          initialStudentName={prefillEnrollData.name}
          onClose={() => setEnrollModalOpen(false)}
          onSuccess={fetchData}
        />
      </>
    )
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200/80 shadow-2xs self-start">
          <button
            type="button"
            onClick={() => {
              setViewMode('students')
              setSearch('')
              setSubmittedSearch('')
            }}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${viewMode === 'students'
              ? 'bg-[#1677FF] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Learners Directory
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('enrollments')
              setSearch('')
              setSubmittedSearch('')
            }}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${viewMode === 'enrollments'
              ? 'bg-[#1677FF] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Enrollments Ledger
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchData}
            className="p-2 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Data"
          >
            <ArrowsClockwise size={16} />
          </button>

          <button
            type="button"
            onClick={() => handleOpenEnrollModal()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1677FF] hover:bg-[#0F62E6] px-4 py-2 rounded-xl transition-colors shadow-sm shadow-[#1677FF]/25 cursor-pointer"
          >
            <UserPlus size={15} weight="bold" />
            <span>Grant Enrollment</span>
          </button>
        </div>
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
              placeholder={
                viewMode === 'students'
                  ? 'Search students by name, email, college, phone...'
                  : 'Search enrollments by student name, email, course title, or payment ID...'
              }
              className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900"
            />
          </form>

          {viewMode === 'enrollments' && (
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              {(['ALL', 'CONFIRMED', 'COMPLETED', 'PENDING', 'CANCELLED'] as EnrollmentFilter[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEnrollmentStatusFilter(st)}
                    className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${enrollmentStatusFilter === st
                      ? 'bg-[#1677FF] text-white border-[#1677FF]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          )}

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

      {/* Main Content Table */}
      {viewMode === 'students' ? (
        <AdminCard className="overflow-hidden" bodyClassName="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
              <span>Loading learner records...</span>
            </div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <Users size={32} className="text-slate-300" />
              <span className="font-semibold text-slate-600">No registered students found</span>
              <p className="text-[11px] text-slate-400">Try adjusting your search criteria.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-semibold text-slate-400">
                  <tr>
                    <th className="py-3.5 px-5">Learner Profile</th>
                    <th className="py-3.5 px-4">Contact & Institution</th>
                    <th className="py-3.5 px-4">Course Enrollments</th>
                    <th className="py-3.5 px-4">Event Bookings</th>
                    <th className="py-3.5 px-4">Joined</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((student) => {
                    const activeCourses = student.enrollments?.active || 0
                    const totalCourses = student.enrollments?.total || 0

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#1677FF] flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                              {student.avatar ? (
                                <img
                                  src={student.avatar}
                                  alt={student.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                student.name?.charAt(0).toUpperCase() || 'S'
                              )}
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => setSelectedStudentId(student.id)}
                                className="font-bold text-slate-900 hover:text-[#1677FF] block text-left cursor-pointer"
                              >
                                {student.name}
                              </button>
                              <span className="text-[11px] text-slate-400">{student.email}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div>
                            <span className="text-slate-700 font-medium block">
                              {student.studentProfile?.college || 'Institution not set'}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                              {student.studentProfile?.phone && (
                                <span className="flex items-center gap-1">
                                  <Phone size={11} />
                                  {student.studentProfile.phone}
                                </span>
                              )}
                              {student.studentProfile?.graduationYear && (
                                <span>· Class of {student.studentProfile.graduationYear}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {activeCourses > 0 ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200/70">
                                <BookOpen size={12} />
                                {activeCourses} Active
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">None Active</span>
                            )}
                            {totalCourses > 0 && (
                              <span className="text-[11px] text-slate-400">
                                ({totalCourses} total)
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <CalendarCheck size={14} className="text-[#1677FF]" />
                            <span className="font-semibold">
                              {student.studentProfile?._count?.eventRegistrations || 0}
                            </span>
                            <span className="text-slate-400 text-[11px]">sessions</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                          {new Date(student.createdAt).toLocaleDateString()}
                        </td>

                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedStudentId(student.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye size={13} />
                              <span>View Profile</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEnrollModal(student.email, student.name)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                            >
                              <UserPlus size={13} weight="bold" />
                              <span>Enroll</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
      ) : (
        <AdminCard className="overflow-hidden" bodyClassName="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
              <span>Loading enrollments ledger...</span>
            </div>
          ) : enrollments.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <BookOpen size={32} className="text-slate-300" />
              <span className="font-semibold text-slate-600">No enrollment records found</span>
              <p className="text-[11px] text-slate-400">
                Try switching the status filter or clearing your search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-semibold text-slate-400">
                  <tr>
                    <th className="py-3.5 px-5">Learner</th>
                    <th className="py-3.5 px-4">Course</th>
                    <th className="py-3.5 px-4">Tuition & Reference</th>
                    <th className="py-3.5 px-4">Enrolled On</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.map((enr) => (
                    <tr key={enr.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-slate-900 block">{enr.studentName}</span>
                        <span className="text-[11px] text-slate-400 block">{enr.email}</span>
                        {enr.phone && (
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {enr.phone}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={
                              enr.course.thumbnail ||
                              'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100'
                            }
                            alt={enr.course.title}
                            className="w-10 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block line-clamp-1">
                              {enr.course.title}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] font-semibold text-[#1677FF] bg-blue-50 px-1.5 py-0.5 rounded">
                                {enr.course.category}
                              </span>
                              {enr.course.isArchived && (
                                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                  Archived
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block tabular-nums">
                          ₹{(enr.amount ?? 0).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {enr.paymentId || 'MANUAL_GRANT'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {new Date(enr.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge status={enr.status} />
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {enr.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(enr.id, 'COMPLETED')}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                            >
                              <Check size={12} weight="bold" />
                              <span>Complete</span>
                            </button>
                          )}
                          {enr.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(enr.id, 'CANCELLED')}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                            >
                              <X size={12} weight="bold" />
                              <span>Cancel</span>
                            </button>
                          )}
                          {enr.status === 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(enr.id, 'CONFIRMED')}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                            >
                              <span>Reactivate</span>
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
      )}

      {/* Manual Enrollment Grant Modal */}
      <AdminEnrollModal
        isOpen={enrollModalOpen}
        initialEmail={prefillEnrollData.email}
        initialStudentName={prefillEnrollData.name}
        onClose={() => setEnrollModalOpen(false)}
        onSuccess={fetchData}
      />
    </div>
  )
}
