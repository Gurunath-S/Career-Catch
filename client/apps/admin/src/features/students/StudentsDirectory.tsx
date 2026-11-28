import { useState, useEffect, useMemo } from 'react'
import {
  adminApi,
  type StudentListItem,
  type EnrollmentItem,
} from '../../services/adminApi'
import { StudentDetailDrawer } from './StudentDetailDrawer'
import { AdminEnrollModal } from './AdminEnrollModal'
import {
  Users,
  GraduationCap,
  MagnifyingGlass,
  UserPlus,
  ArrowsClockwise,
  Eye,
  CheckCircle,
  WarningCircle,
  BookOpen,
  CalendarCheck,
  Phone,
  CurrencyInr,
  DotsThreeVertical,
  Check,
  X,
  Buildings,
} from '@phosphor-icons/react'

type ViewMode = 'students' | 'enrollments'
type EnrollmentFilter = 'ALL' | 'CONFIRMED' | 'COMPLETED' | 'PENDING' | 'CANCELLED' | 'REFUNDED'

export function StudentsDirectory() {
  const [viewMode, setViewMode] = useState<ViewMode>('students')
  const [students, setStudents] = useState<StudentListItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState<EnrollmentFilter>('ALL')

  // Modals & Drawers
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [enrollModalOpen, setEnrollModalOpen] = useState(false)
  const [prefillEnrollData, setPrefillEnrollData] = useState<{ email: string; name: string }>({
    email: '',
    name: '',
  })

  // Feedback notifications
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      if (viewMode === 'students') {
        const res = await adminApi.listStudents({ search: search.trim() || undefined })
        setStudents(res.data)
      } else {
        const res = await adminApi.listEnrollments({
          search: search.trim() || undefined,
          status: enrollmentStatusFilter,
        })
        setEnrollments(res.data)
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [viewMode, enrollmentStatusFilter])

  // Debounced or on-submit search
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchData()
  }

  const handleOpenDetail = (studentId: string) => {
    setSelectedStudentId(studentId)
    setDrawerOpen(true)
  }

  const handleOpenEnrollModal = (email = '', name = '') => {
    setPrefillEnrollData({ email, name })
    setEnrollModalOpen(true)
  }

  const handleUpdateStatus = async (enrollmentId: number, nextStatus: string) => {
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const updated = await adminApi.updateEnrollmentStatus(enrollmentId, nextStatus)
      setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)))
      setSuccessMessage(`Enrollment #${enrollmentId} status updated to ${nextStatus}.`)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update enrollment status')
    }
  }

  // Aggregate stats across students and enrollments
  const stats = useMemo(() => {
    const totalStudents = students.length
    const totalEnrs = enrollments.length
    const confirmedCount = enrollments.filter((e) => e.status === 'CONFIRMED').length
    const completedCount = enrollments.filter((e) => e.status === 'COMPLETED').length
    return { totalStudents, totalEnrs, confirmedCount, completedCount }
  }, [students, enrollments])

  return (
    <div className="space-y-6 w-full min-w-0 font-inter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 font-display">
              Student Directory & Enrollment Ledger
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              Phase 3 Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Audit learner profiles, inspect academic qualifications, manage course enrollments, and grant counselor admissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Switch View Mode */}
          <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              onClick={() => {
                setViewMode('students')
                setSearch('')
              }}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'students'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Learners Directory
            </button>
            <button
              onClick={() => {
                setViewMode('enrollments')
                setSearch('')
              }}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'enrollments'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Enrollments Ledger
            </button>
          </div>

          <button
            onClick={fetchData}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Data"
          >
            <ArrowsClockwise size={16} />
          </button>

          <button
            onClick={() => handleOpenEnrollModal()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <UserPlus size={16} weight="bold" />
            Grant Enrollment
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

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <MagnifyingGlass size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              viewMode === 'students'
                ? 'Search students by name, email, college, phone...'
                : 'Search enrollments by student name, email, course title, or payment ID...'
            }
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
          />
        </form>

        {viewMode === 'enrollments' && (
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {(['ALL', 'CONFIRMED', 'COMPLETED', 'PENDING', 'CANCELLED'] as EnrollmentFilter[]).map(
              (st) => (
                <button
                  key={st}
                  onClick={() => setEnrollmentStatusFilter(st)}
                  className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                    enrollmentStatusFilter === st
                      ? 'bg-slate-900 text-white border-slate-900'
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
            onClick={() => {
              setSearch('')
              fetchData()
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-2 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            Clear Search
          </button>
        )}
      </div>

      {/* Main Content View */}
      {viewMode === 'students' ? (
        /* ─── TAB 1: LEARNERS DIRECTORY ─────────────────────────── */
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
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
                <thead className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Learner Profile</th>
                    <th className="py-3 px-4">Contact & Institution</th>
                    <th className="py-3 px-4">Course Enrollments</th>
                    <th className="py-3 px-4">Event Bookings</th>
                    <th className="py-3 px-4">Registered Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((student) => {
                    const activeCourses = student.enrollments?.active || 0
                    const totalCourses = student.enrollments?.total || 0

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                        {/* Learner Profile */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs border border-slate-200 shrink-0 overflow-hidden">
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
                              <span className="font-bold text-slate-900 block">{student.name}</span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {student.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Contact & Institution */}
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="text-slate-700 font-medium block">
                              {student.studentProfile?.college || 'Institution not set'}
                            </span>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              {student.studentProfile?.phone && (
                                <span className="flex items-center gap-1 font-mono">
                                  <Phone size={10} />
                                  {student.studentProfile.phone}
                                </span>
                              )}
                              {student.studentProfile?.graduationYear && (
                                <span>• Class of {student.studentProfile.graduationYear}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Course Enrollments */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {activeCourses > 0 ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                <BookOpen size={12} />
                                {activeCourses} Active
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">None Active</span>
                            )}
                            {totalCourses > 0 && (
                              <span className="text-[10px] text-slate-500 font-medium">
                                ({totalCourses} total)
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Events Bookings */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <CalendarCheck size={13} className="text-blue-600" />
                            <span className="font-semibold">
                              {student.studentProfile?._count?.eventRegistrations || 0}
                            </span>
                            <span className="text-slate-400 text-[10px]">sessions</span>
                          </div>
                        </td>

                        {/* Registered Date */}
                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                          {new Date(student.createdAt).toLocaleDateString()}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenDetail(student.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                              title="Audit Profile"
                            >
                              <Eye size={13} />
                              Profile
                            </button>

                            <button
                              onClick={() => handleOpenEnrollModal(student.email, student.name)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100/80 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                              title="Grant Course Enrollment"
                            >
                              <UserPlus size={13} weight="bold" />
                              Enroll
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
        </div>
      ) : (
        /* ─── TAB 2: ENROLLMENTS LEDGER ───────────────────────────── */
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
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
                <thead className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Learner</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Tuition & Reference</th>
                    <th className="py-3 px-4">Enrolled On</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Operational State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.map((enr) => {
                    return (
                      <tr key={enr.id} className="hover:bg-slate-50/50 transition-colors">
                        {/* Learner */}
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-bold text-slate-900 block">{enr.studentName}</span>
                            <span className="text-[11px] text-slate-400 font-mono">{enr.email}</span>
                            {enr.phone && (
                              <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                                {enr.phone}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Course */}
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
                                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded">
                                  {enr.course.category}
                                </span>
                                {enr.course.isArchived && (
                                  <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                    Archived
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Tuition & Reference */}
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-bold text-slate-900 block">
                              ₹{(enr.amount ?? 0).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                              {enr.paymentId || 'MANUAL_GRANT'}
                            </span>
                          </div>
                        </td>

                        {/* Enrolled On */}
                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                          {new Date(enr.createdAt).toLocaleDateString()}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              enr.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : enr.status === 'COMPLETED'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : enr.status === 'CANCELLED'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {enr.status}
                          </span>
                        </td>

                        {/* Operational State Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            {enr.status !== 'COMPLETED' && (
                              <button
                                onClick={() => handleUpdateStatus(enr.id, 'COMPLETED')}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors cursor-pointer"
                                title="Mark as Completed"
                              >
                                <Check size={12} weight="bold" />
                                Complete
                              </button>
                            )}
                            {enr.status !== 'CANCELLED' && (
                              <button
                                onClick={() => handleUpdateStatus(enr.id, 'CANCELLED')}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded transition-colors cursor-pointer"
                                title="Cancel Enrollment"
                              >
                                <X size={12} weight="bold" />
                                Cancel
                              </button>
                            )}
                            {enr.status === 'CANCELLED' && (
                              <button
                                onClick={() => handleUpdateStatus(enr.id, 'CONFIRMED')}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded transition-colors cursor-pointer"
                                title="Reactivate Enrollment"
                              >
                                Reactivate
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
      )}

      {/* Student Audit Detail Drawer */}
      <StudentDetailDrawer
        studentId={selectedStudentId}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onEnrollCourse={(email, name) => {
          setDrawerOpen(false)
          handleOpenEnrollModal(email, name)
        }}
      />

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
