import { useQuery } from '@tanstack/react-query'
import { adminApi, resolveAdminAssetUrl } from '../../services/adminApi'
import {
  X,
  GraduationCap,
  Phone,
  Buildings,
  Briefcase,
  Target,
  ArrowsClockwise,
  UserPlus,
} from '@phosphor-icons/react'

interface StudentDetailDrawerProps {
  studentId: string | null
  isOpen: boolean
  onClose: () => void
  onEnrollCourse: (email: string, name: string) => void
}

export function StudentDetailDrawer({
  studentId,
  isOpen,
  onClose,
  onEnrollCourse,
}: StudentDetailDrawerProps) {
  const studentQuery = useQuery({
    queryKey: ['admin', 'student', studentId],
    queryFn: ({ signal }) => adminApi.getStudentById(studentId!, signal),
    enabled: isOpen && Boolean(studentId),
  })

  const student = isOpen ? studentQuery.data ?? null : null
  const loading = studentQuery.isPending
  const error = studentQuery.error
    ? studentQuery.error instanceof Error
      ? studentQuery.error.message
      : 'Failed to load student details'
    : null

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex justify-end font-inter">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm border border-blue-200/60 overflow-hidden">
              {student?.avatar ? (
                <img
                  src={resolveAdminAssetUrl(student.avatar)}
                  alt={student.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                student?.name?.charAt(0).toUpperCase() || 'S'
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                {student?.name || 'Student Profile'}
              </h2>
              <span className="text-[11px] text-slate-500 font-medium">
                {student?.email || 'Loading learner record...'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
              <span>Fetching student audit record...</span>
            </div>
          )}

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {student && !loading && (
            <>
              {/* Quick Summary Pill Bar */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Total Enrollments
                  </span>
                  <span className="text-lg font-bold text-slate-900 mt-0.5 block font-display">
                    {student.enrollments?.length || 0}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200/80">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
                    Active Courses
                  </span>
                  <span className="text-lg font-bold text-emerald-900 mt-0.5 block font-display">
                    {student.enrollments?.filter((e) => e.status === 'CONFIRMED' || e.status === 'PENDING').length || 0}
                  </span>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200/80">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                    Registered Events
                  </span>
                  <span className="text-lg font-bold text-blue-900 mt-0.5 block font-display">
                    {student.studentProfile?.eventRegistrations?.length || 0}
                  </span>
                </div>
              </div>

              {/* Academic & Background Info */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display border-b border-slate-100 pb-2">
                  Academic & Contact Profile
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50/60 border border-slate-200/80 rounded-xl space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Phone size={13} />
                      Phone Number
                    </span>
                    <span className="font-semibold text-slate-800">
                      {student.studentProfile?.phone || 'Not provided'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50/60 border border-slate-200/80 rounded-xl space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Buildings size={13} />
                      College / Institution
                    </span>
                    <span className="font-semibold text-slate-800">
                      {student.studentProfile?.college || 'Not specified'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50/60 border border-slate-200/80 rounded-xl space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <GraduationCap size={13} />
                      Education & Degree
                    </span>
                    <span className="font-semibold text-slate-800">
                      {student.studentProfile?.education || 'Undergraduate'}
                      {student.studentProfile?.graduationYear
                        ? ` (Class of ${student.studentProfile.graduationYear})`
                        : ''}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50/60 border border-slate-200/80 rounded-xl space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Briefcase size={13} />
                      Current Role / Status
                    </span>
                    <span className="font-semibold text-slate-800">
                      {student.studentProfile?.currentRole || 'Student Learner'}
                    </span>
                  </div>
                </div>

                {student.studentProfile?.learningGoal && (
                  <div className="p-3 bg-blue-50/50 border border-blue-200/60 rounded-xl text-xs space-y-1">
                    <span className="text-[10px] font-semibold text-blue-700 flex items-center gap-1.5">
                      <Target size={13} />
                      Primary Learning Goal
                    </span>
                    <p className="text-slate-800 font-medium">
                      {student.studentProfile.learningGoal}
                    </p>
                  </div>
                )}

                {/* Skills tags */}
                {student.studentProfile?.skills && student.studentProfile.skills.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-500">Declared Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                      {student.studentProfile.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Course Enrollments Ledger */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display">
                    Course Enrollments ({student.enrollments?.length || 0})
                  </h3>
                  <button
                    onClick={() => onEnrollCourse(student.email, student.name)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <UserPlus size={13} weight="bold" />
                    Grant Enrollment
                  </button>
                </div>

                {(!student.enrollments || student.enrollments.length === 0) ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No course enrollments recorded for this learner.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {student.enrollments.map((enr) => (
                      <div
                        key={enr.id}
                        className="p-3 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              resolveAdminAssetUrl(enr.course.thumbnail) ||
                              'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100'
                            }
                            alt={enr.course.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100'
                            }}
                            className="w-10 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <span className="text-xs font-bold text-slate-900 block line-clamp-1">
                              {enr.course.title}
                            </span>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span>Enrolled: {new Date(enr.createdAt).toLocaleDateString()}</span>
                              {enr.amount !== null && enr.amount !== undefined && (
                                <>
                                  <span>•</span>
                                  <span className="font-semibold text-slate-700">₹{enr.amount.toLocaleString('en-IN')}</span>
                                </>
                              )}
                              {enr.paymentId && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono text-slate-500">{enr.paymentId}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            enr.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : enr.status === 'COMPLETED'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : enr.status === 'CANCELLED'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {enr.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Event Registrations */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display border-b border-slate-100 pb-2">
                  Event Registrations ({student.studentProfile?.eventRegistrations?.length || 0})
                </h3>

                {(!student.studentProfile?.eventRegistrations ||
                  student.studentProfile.eventRegistrations.length === 0) ? (
                  <p className="text-xs text-slate-400 py-2 text-center">
                    No masterclass or event bookings.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {student.studentProfile.eventRegistrations.map((reg) => (
                      <div
                        key={reg.id}
                        className="p-3 bg-slate-50/70 border border-slate-200/80 rounded-xl flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900 block">{reg.event.title}</span>
                          <span className="text-[10px] text-slate-500">
                            {new Date(reg.event.eventDate).toLocaleDateString()} • {reg.event.location}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Confirmed
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 bg-slate-50/70 flex items-center justify-between">
          <span className="text-[11px] text-slate-400 font-mono">
            Student ID: {student?.id || studentId}
          </span>
          <button
            onClick={onClose}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3.5 py-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
