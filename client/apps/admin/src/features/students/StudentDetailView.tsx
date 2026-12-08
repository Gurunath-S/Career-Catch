import { useState, useEffect } from 'react'
import { adminApi, type StudentDetail } from '../../services/adminApi'
import {
  AdminCard,
  AdminSubCard,
  KeyValueRow,
  StatusBadge,
  DetailActionBar,
  DetailFooterBar,
} from '../../components/ui/AdminPrimitives'
import {
  ArrowsClockwise,
  UserPlus,
  BookOpen,
  CalendarBlank,
  FileText,
  CaretRight,
  X,
} from '@phosphor-icons/react'

interface StudentDetailViewProps {
  studentId: string
  onBack: () => void
  onEnrollCourse: (email: string, name: string) => void
}

export function StudentDetailView({
  studentId,
  onBack,
  onEnrollCourse,
}: StudentDetailViewProps) {
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStudent = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await adminApi.getStudentById(studentId)
      setStudent(data)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load student details'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudent()
  }, [studentId])

  if (loading) {
    return (
      <AdminCard bodyClassName="py-20 text-center">
        <div className="flex flex-col items-center justify-center gap-2.5 text-xs text-slate-400">
          <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
          <span>Loading learner profile...</span>
        </div>
      </AdminCard>
    )
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <AdminCard bodyClassName="p-8 text-center">
          <p className="text-sm font-semibold text-rose-600">
            {error || 'Student record not found.'}
          </p>
        </AdminCard>
        <DetailFooterBar metaText={`Student ID: ${studentId}`} backLabel="Back to Students" onBack={onBack} />
      </div>
    )
  }

  const enrollments = student.enrollments || []
  const eventRegs = student.studentProfile?.eventRegistrations || []
  const activeCount = enrollments.filter(
    (e) => e.status === 'CONFIRMED' || e.status === 'PENDING'
  ).length
  const completedCount = enrollments.filter((e) => e.status === 'COMPLETED').length
  const totalTuitionPaid = enrollments.reduce((sum, e) => sum + (e.amount ?? 0), 0)
  const latestEnrollment = enrollments[0]
  const latestEvent = eventRegs[0]
  const overallStatus = activeCount > 0 || completedCount > 0 ? 'ACTIVE' : 'PENDING'
  const overallStatusLabel =
    activeCount > 0 ? 'Active Learner' : completedCount > 0 ? 'Alumni' : 'Registered'

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'Pending'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Top Status & Action Toolbar matching reference screenshot */}
      <DetailActionBar
        status={overallStatus}
        statusLabel={overallStatusLabel}
        actions={
          <>
            <button
              type="button"
              onClick={() => onEnrollCourse(student.email, student.name)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 text-[#1677FF] text-xs font-semibold transition-colors cursor-pointer"
            >
              <UserPlus size={14} weight="bold" />
              <span>Grant Enrollment</span>
            </button>

            <button
              type="button"
              onClick={loadStudent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowsClockwise size={14} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
            >
              <X size={14} weight="bold" />
              <span>Close</span>
            </button>
          </>
        }
      />

      {/* Main 12-Col Bento Grid (8 cols main + 4 cols summary panel) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Columns */}
        <div className="xl:col-span-8 space-y-5">
          {/* Top 3-Card Row: Learner Summary | Academic Snapshot | Learner Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <AdminCard title="Learner Summary">
              <div className="space-y-0.5">
                <KeyValueRow label="Student ID" value={student.id.slice(0, 10)} />
                <KeyValueRow label="Full Name" value={student.name} />
                <KeyValueRow
                  label="College"
                  value={student.studentProfile?.college || 'Not specified'}
                />
                <KeyValueRow
                  label="Education"
                  value={student.studentProfile?.education || 'Undergraduate'}
                />
                <KeyValueRow
                  label="Grad Year"
                  value={student.studentProfile?.graduationYear || '—'}
                />
                <KeyValueRow
                  label="Role"
                  value={student.studentProfile?.currentRole || 'Student Learner'}
                />
                <KeyValueRow label="Joined" value={formatDate(student.createdAt)} />
              </div>
            </AdminCard>

            <AdminCard title="Contact & Snapshot">
              <div className="flex flex-col justify-between h-full gap-4">
                <div className="space-y-0.5">
                  <KeyValueRow label="Email" value={student.email} />
                  <KeyValueRow
                    label="Phone"
                    value={student.studentProfile?.phone || 'Not provided'}
                  />
                  <KeyValueRow
                    label="Interest"
                    value={student.studentProfile?.interestedCourse || 'General'}
                  />
                  <KeyValueRow label="Active Courses" value={activeCount} />
                  <KeyValueRow label="Events" value={eventRegs.length} />
                </div>

                <button
                  type="button"
                  onClick={() => onEnrollCourse(student.email, student.name)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold shadow-sm shadow-[#1677FF]/25 transition-all cursor-pointer"
                >
                  Grant Course Access
                </button>
              </div>
            </AdminCard>

            <AdminCard title="Learner Timeline">
              <div className="space-y-3.5 text-[13px]">
                <div>
                  <div className="text-slate-400 text-xs">Registered</div>
                  <div className="text-emerald-600 font-semibold mt-0.5">
                    {formatDate(student.createdAt)}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 text-xs">First Enrollment</div>
                  <div
                    className={`font-semibold mt-0.5 ${
                      latestEnrollment ? 'text-emerald-600' : 'text-amber-500'
                    }`}
                  >
                    {latestEnrollment ? formatDate(latestEnrollment.createdAt) : 'Pending'}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 text-xs">Workshop Registration</div>
                  <div
                    className={`font-semibold mt-0.5 ${
                      latestEvent ? 'text-emerald-600' : 'text-amber-500'
                    }`}
                  >
                    {latestEvent ? formatDate(latestEvent.createdAt) : 'Pending'}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 text-xs">Course Completion</div>
                  <div
                    className={`font-semibold mt-0.5 ${
                      completedCount > 0 ? 'text-emerald-600' : 'text-amber-500'
                    }`}
                  >
                    {completedCount > 0 ? `${completedCount} Completed` : 'In Progress'}
                  </div>
                </div>
              </div>
            </AdminCard>
          </div>

          {/* Bottom 2-Card Row: Learning Notes (7/12) + Enrollments & Documents (5/12) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <AdminCard
              className="md:col-span-7"
              title="Learning Profile & Goals"
              action={
                student.studentProfile?.skills && student.studentProfile.skills.length > 0 ? (
                  <span className="text-xs font-semibold text-[#1677FF]">
                    {student.studentProfile.skills.length} Skills
                  </span>
                ) : null
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <AdminSubCard>
                  <span className="text-[11px] text-slate-400 block">Primary Goal</span>
                  <h4 className="text-[14px] font-bold text-slate-900 mt-1">
                    {student.studentProfile?.interestedCourse || 'Career Upskilling'}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    {student.studentProfile?.learningGoal ||
                      'No primary learning goal recorded by the learner yet.'}
                  </p>
                </AdminSubCard>

                <AdminSubCard>
                  <span className="text-[11px] text-slate-400 block">Background & Skills</span>
                  <h4 className="text-[14px] font-bold text-slate-900 mt-1">
                    {student.studentProfile?.currentRole || 'Student Learner'}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    {student.studentProfile?.bio || 'No bio provided yet.'}
                  </p>
                  {student.studentProfile?.skills && student.studentProfile.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {student.studentProfile.skills.slice(0, 6).map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-semibold bg-white text-slate-700 px-2 py-0.5 rounded-md border border-slate-200/80"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </AdminSubCard>
              </div>
            </AdminCard>

            <AdminCard
              className="md:col-span-5"
              title="Enrollments & Files"
              subtitle={`${enrollments.length} courses · ${eventRegs.length} events`}
            >
              <div className="space-y-2.5">
                {student.studentProfile?.resumeUrl && (
                  <a
                    href={student.studentProfile.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-slate-50/85 border border-slate-200/60 hover:border-blue-200 flex items-center justify-between gap-2.5 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#1677FF] text-white flex items-center justify-center shrink-0">
                        <FileText size={16} weight="bold" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          learner_resume.pdf
                        </div>
                        <div className="text-[10px] text-slate-400">Uploaded Resume</div>
                      </div>
                    </div>
                    <CaretRight size={14} className="text-slate-400 shrink-0" />
                  </a>
                )}

                {enrollments.length === 0 && eventRegs.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    No course enrollments or workshop registrations yet.
                  </div>
                ) : (
                  <>
                    {enrollments.map((enr) => (
                      <div
                        key={enr.id}
                        className="p-2.5 rounded-xl bg-slate-50/85 border border-slate-200/60 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#1677FF] text-white flex items-center justify-center shrink-0">
                            <BookOpen size={15} weight="bold" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {enr.course.title}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {formatDate(enr.createdAt)} · ₹{(enr.amount ?? 0).toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={enr.status} />
                      </div>
                    ))}

                    {eventRegs.map((reg) => (
                      <div
                        key={reg.id}
                        className="p-2.5 rounded-xl bg-slate-50/85 border border-slate-200/60 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1677FF] flex items-center justify-center shrink-0">
                            <CalendarBlank size={15} weight="bold" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {reg.event.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {formatDate(reg.event.eventDate)} · {reg.event.location}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status="CONFIRMED" />
                      </div>
                    ))}
                  </>
                )}
              </div>
            </AdminCard>
          </div>
        </div>

        {/* Right 4 Columns: Tuition & Enrollment Snapshot (matching Billing Snapshot) */}
        <AdminCard className="xl:col-span-4" title="Enrollment Snapshot">
          <div className="space-y-4">
            <AdminSubCard title="Tuition Summary">
              <KeyValueRow
                label="Total Tuition Paid"
                value={`₹${totalTuitionPaid.toLocaleString('en-IN')}`}
              />
              <KeyValueRow label="Total Enrollments" value={enrollments.length} />
              <KeyValueRow label="Active Courses" value={activeCount} />
              <div className="border-t border-slate-200/70 mt-2 pt-2">
                <KeyValueRow label="Completed Tracks" value={completedCount} />
              </div>
            </AdminSubCard>

            <AdminSubCard title="Latest Payment Details">
              <KeyValueRow
                label="Payment Status"
                value={
                  latestEnrollment ? (
                    <StatusBadge status={latestEnrollment.status} />
                  ) : (
                    <StatusBadge status="PENDING" />
                  )
                }
              />
              <KeyValueRow
                label="Reference ID"
                value={latestEnrollment?.paymentId || 'MANUAL_GRANT'}
              />
              <KeyValueRow
                label="Payment Date"
                value={latestEnrollment ? formatDate(latestEnrollment.createdAt) : '—'}
              />
            </AdminSubCard>

            <AdminSubCard title="Account Details">
              <KeyValueRow label="Account ID" value={student.id.slice(0, 12)} />
              <KeyValueRow
                label="Events Booked"
                value={`${eventRegs.length} ${eventRegs.length === 1 ? 'event' : 'events'}`}
              />
            </AdminSubCard>
          </div>
        </AdminCard>
      </div>

      {/* Bottom Footer Bar matching screenshot */}
      <DetailFooterBar
        metaText={`Joined: ${formatDate(student.createdAt)} · ${student.email}`}
        backLabel="Back to Students"
        onBack={onBack}
      />
    </div>
  )
}
