import { useQuery } from '@tanstack/react-query'
import { adminApi } from '../../services/adminApi'
import type { AdminTab } from '../../components/layout/AdminLayout'
import {
  AdminCard,
  AdminSubCard,
  StatusBadge,
} from '../../components/ui/AdminPrimitives'
import {
  Users,
  GraduationCap,
  EnvelopeSimple,
  CalendarCheck,
  CalendarBlank,
  ArrowRight,
  WarningCircle,
  ArrowClockwise,
  ClockCounterClockwise,
  Gear,
  Plus,
} from '@phosphor-icons/react'

interface DashboardOverviewProps {
  onNavigateTab: (tab: AdminTab) => void
}

export function DashboardOverview({ onNavigateTab }: DashboardOverviewProps) {
  const studentsQuery = useQuery({
    queryKey: ['admin', 'students', { search: '' }],
    queryFn: ({ signal }) => adminApi.listStudents(undefined, signal),
  })

  const coursesQuery = useQuery({
    queryKey: ['admin', 'courses'],
    queryFn: ({ signal }) => adminApi.listCourses(signal),
  })

  const enquiriesQuery = useQuery({
    queryKey: ['admin', 'enquiries', { search: '', status: 'ALL' }],
    queryFn: ({ signal }) => adminApi.listEnquiries(undefined, signal),
  })

  const demosQuery = useQuery({
    queryKey: ['admin', 'demos', { search: '', status: 'ALL' }],
    queryFn: ({ signal }) => adminApi.listDemos(undefined, signal),
  })

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: ({ signal }) => adminApi.listEvents(signal),
  })

  const loading =
    studentsQuery.isPending ||
    coursesQuery.isPending ||
    enquiriesQuery.isPending ||
    demosQuery.isPending ||
    eventsQuery.isPending

  const allFailed =
    studentsQuery.isError &&
    coursesQuery.isError &&
    enquiriesQuery.isError &&
    demosQuery.isError &&
    eventsQuery.isError

  const firstError =
    studentsQuery.error ||
    coursesQuery.error ||
    enquiriesQuery.error ||
    demosQuery.error ||
    eventsQuery.error

  const error = allFailed
    ? firstError instanceof Error
      ? firstError.message
      : 'Failed to load dashboard data'
    : null

  const loadDashboardData = () => {
    void Promise.all([
      studentsQuery.refetch(),
      coursesQuery.refetch(),
      enquiriesQuery.refetch(),
      demosQuery.refetch(),
      eventsQuery.refetch(),
    ])
  }

  const coursesList = coursesQuery.data?.data || []
  const data = {
    studentsTotal: studentsQuery.data
      ? studentsQuery.data.meta?.total ?? studentsQuery.data.data.length
      : null,
    coursesTotal: coursesQuery.data
      ? coursesQuery.data.meta?.total ?? coursesList.length
      : null,
    coursesPublished: coursesQuery.data
      ? coursesList.filter((c) => c.isPublished && !c.isArchived).length
      : null,
    enquiries: enquiriesQuery.data?.data || [],
    demos: demosQuery.data?.data || [],
    demosTotal: demosQuery.data
      ? demosQuery.data.meta?.total ?? demosQuery.data.data.length
      : null,
    events: eventsQuery.data || [],
  }

  const newEnquiriesCount = data.enquiries.filter((e) => e.status === 'NEW').length
  const contactedEnquiriesCount = data.enquiries.filter((e) => e.status === 'CONTACTED').length
  const enrolledEnquiriesCount = data.enquiries.filter((e) => e.status === 'ENROLLED').length
  const pendingDemosCount = data.demos.filter((d) => d.status === 'PENDING').length
  const totalWorkshopRegistrations = data.events.reduce(
    (acc, curr) => acc + (curr.registeredCount || 0),
    0
  )

  if (loading) {
    return (
      <div className="space-y-5 w-full min-w-0 animate-pulse">
        <div className="h-10 rounded-xl bg-white/80 border border-slate-200/70" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/70 h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/70 h-80" />
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/70 h-80" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <AdminCard className="max-w-lg mx-auto text-center" bodyClassName="py-12 px-6">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <WarningCircle size={24} weight="bold" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Unable to Load Dashboard</h3>
        <p className="text-xs text-slate-500 mt-1.5">{error}</p>
        <button
          type="button"
          onClick={loadDashboardData}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>Try Again</span>
        </button>
      </AdminCard>
    )
  }

  const kpiCards = [
    {
      label: 'Registered Students',
      value: data.studentsTotal !== null ? data.studentsTotal.toLocaleString() : '0',
      note: 'Active learner profiles',
      icon: Users,
      iconBg: 'bg-blue-50 text-[#1677FF]',
      tab: 'students' as AdminTab,
    },
    {
      label: 'Published Courses',
      value: String(data.coursesPublished ?? 0),
      total: `/ ${data.coursesTotal ?? 0} total`,
      note: 'Live in public catalog',
      icon: GraduationCap,
      iconBg: 'bg-emerald-50 text-emerald-600',
      tab: 'courses' as AdminTab,
    },
    {
      label: 'New Inquiries',
      value: String(newEnquiriesCount),
      total: `/ ${data.enquiries.length} total`,
      note: newEnquiriesCount === 1 ? '1 awaiting callback' : `${newEnquiriesCount} awaiting callback`,
      icon: EnvelopeSimple,
      iconBg: 'bg-amber-50 text-amber-600',
      tab: 'enquiries' as AdminTab,
    },
    {
      label: 'Pending Demos',
      value: String(pendingDemosCount),
      total: `/ ${data.demosTotal ?? 0} total`,
      note: '1-on-1 sessions to schedule',
      icon: CalendarCheck,
      iconBg: 'bg-indigo-50 text-indigo-600',
      tab: 'demos' as AdminTab,
    },
  ]

  const totalEnquiries = data.enquiries.length || 1

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* ─── TOP ACTION & STATUS BAR ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[13px] text-slate-500 font-medium">Status:</span>
          <StatusBadge status="ACTIVE" customLabel="Operations Live" size="md" />
          <span className="text-xs text-slate-400 hidden md:inline">
            {data.coursesPublished ?? 0} live courses · {newEnquiriesCount} new leads ·{' '}
            {pendingDemosCount} pending demos
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('courses')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/60 text-[#1677FF] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus size={14} weight="bold" />
            <span>Manage Courses</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('enquiries')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Review Leads</span>
            <ArrowRight size={13} weight="bold" />
          </button>

          <button
            type="button"
            onClick={loadDashboardData}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            title="Refresh overview"
            aria-label="Refresh overview"
          >
            <ArrowClockwise size={16} weight="bold" />
          </button>
        </div>
      </div>

      {/* ─── INTERACTIVE KPI CARDS ─── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="group text-left bg-white rounded-2xl p-5 border border-slate-200/75 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:shadow-md hover:border-blue-200/80 transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-3 w-full">
                <span className="text-[13px] font-semibold text-slate-500">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl ${card.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon size={18} weight="duotone" />
                </div>
              </div>

              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-[28px] font-bold text-slate-900 tabular-nums leading-none">
                    {card.value}
                  </span>
                  {card.total && (
                    <span className="text-xs font-medium text-slate-400 tabular-nums">
                      {card.total}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{card.note}</span>
                  <ArrowRight
                    size={13}
                    weight="bold"
                    className="text-slate-300 group-hover:text-[#1677FF] group-hover:translate-x-0.5 transition-all"
                  />
                </div>
              </div>
            </button>
          )
        })}
      </section>

      {/* ─── MAIN BENTO WORKSPACE (7 + 5 SPLIT) ─── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left (7 Cols): Admissions Pipeline & Recent Leads */}
        <AdminCard
          className="lg:col-span-7"
          title="Admissions Pipeline"
          subtitle="Recent student inquiries and conversion stages"
          action={
            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs font-semibold text-[#1677FF] hover:text-[#0F62E6] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight size={13} weight="bold" />
            </button>
          }
        >
          {/* Pipeline distribution bar inside tinted sub-card */}
          <AdminSubCard className="mb-4 space-y-2.5">
            <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden flex">
              <div
                className="bg-amber-400 transition-all"
                style={{ width: `${(newEnquiriesCount / totalEnquiries) * 100}%` }}
                title={`New: ${newEnquiriesCount}`}
              />
              <div
                className="bg-[#1677FF] transition-all"
                style={{ width: `${(contactedEnquiriesCount / totalEnquiries) * 100}%` }}
                title={`Contacted: ${contactedEnquiriesCount}`}
              />
              <div
                className="bg-emerald-500 transition-all"
                style={{ width: `${(enrolledEnquiriesCount / totalEnquiries) * 100}%` }}
                title={`Enrolled: ${enrolledEnquiriesCount}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                New ({newEnquiriesCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1677FF]" />
                Contacted ({contactedEnquiriesCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Enrolled ({enrolledEnquiriesCount})
              </span>
            </div>
          </AdminSubCard>

          {data.enquiries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No admissions inquiries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.enquiries.slice(0, 5).map((enq) => {
                const initial = enq.fullName?.charAt(0).toUpperCase() || 'S'

                return (
                  <div
                    key={enq.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1677FF] font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-slate-900 truncate">
                          {enq.fullName}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {enq.course || 'General Counseling'} · {enq.phone}
                        </div>
                      </div>
                    </div>

                    <StatusBadge status={enq.status} />
                  </div>
                )
              })}
            </div>
          )}
        </AdminCard>

        {/* Right (5 Cols): Workshops & Quick Actions */}
        <div className="lg:col-span-5 space-y-5">
          <AdminCard
            title="Workshops & Events"
            subtitle={`${totalWorkshopRegistrations} total registrations`}
            action={
              <button
                type="button"
                onClick={() => onNavigateTab('events')}
                className="text-xs font-semibold text-[#1677FF] hover:text-[#0F62E6] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Manage</span>
                <ArrowRight size={13} weight="bold" />
              </button>
            }
          >
            <div className="space-y-2.5">
              {data.events.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  No workshops scheduled yet.
                </div>
              ) : (
                data.events.slice(0, 3).map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-xl bg-slate-50/85 border border-slate-200/60 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shrink-0">
                        <CalendarBlank size={17} weight="bold" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[13px] font-bold text-slate-900 truncate">
                          {evt.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                          <span
                            className={
                              evt.isPublished
                                ? 'text-emerald-600 font-semibold'
                                : 'text-amber-600 font-semibold'
                            }
                          >
                            {evt.isPublished ? 'Live' : 'Draft'}
                          </span>
                          <span>·</span>
                          <span className="truncate">{evt.speakerName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-slate-900 tabular-nums block">
                        {evt.registeredCount || 0}
                      </span>
                      <span className="text-[10px] text-slate-400">seats</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </AdminCard>

          <AdminCard title="Quick Shortcuts">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('audit-logs')}
                className="p-3.5 rounded-xl bg-slate-50/85 border border-slate-200/60 hover:border-blue-200 hover:bg-blue-50/40 text-left transition-all cursor-pointer group"
              >
                <ClockCounterClockwise
                  size={18}
                  className="text-slate-400 group-hover:text-[#1677FF] mb-1.5"
                />
                <div className="text-[13px] font-bold text-slate-900">Audit Logs</div>
                <div className="text-[11px] text-slate-400">Security history</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('settings')}
                className="p-3.5 rounded-xl bg-slate-50/85 border border-slate-200/60 hover:border-blue-200 hover:bg-blue-50/40 text-left transition-all cursor-pointer group"
              >
                <Gear size={18} className="text-slate-400 group-hover:text-[#1677FF] mb-1.5" />
                <div className="text-[13px] font-bold text-slate-900">Settings</div>
                <div className="text-[11px] text-slate-400">System config</div>
              </button>
            </div>
          </AdminCard>
        </div>
      </section>
    </div>
  )
}
