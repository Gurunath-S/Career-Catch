import { useEffect, useState } from 'react'
import { adminApi } from '../../services/adminApi'
import type { AdminTab } from '../../components/layout/AdminLayout'
import type { Event, Enquiry, DemoRequest } from '@careercatch/shared-types'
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

interface DashboardState {
  studentsTotal: number | null
  coursesTotal: number | null
  coursesPublished: number | null
  enquiries: Enquiry[]
  demos: DemoRequest[]
  demosTotal: number | null
  events: Event[]
}

export function DashboardOverview({ onNavigateTab }: DashboardOverviewProps) {
  const [data, setData] = useState<DashboardState>({
    studentsTotal: null,
    coursesTotal: null,
    coursesPublished: null,
    enquiries: [],
    demos: [],
    demosTotal: null,
    events: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboardData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [studentsRes, coursesRes, enquiriesRes, demosRes, eventsRes] = await Promise.all([
        adminApi.listStudents().catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 100, totalPages: 1 } })),
        adminApi.listCourses().catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 100, totalPages: 1 } })),
        adminApi.listEnquiries().catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 100, totalPages: 1 } })),
        adminApi.listDemos().catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 100, totalPages: 1 } })),
        adminApi.listEvents().catch(() => [] as Event[]),
      ])

      const coursesList = coursesRes.data || []
      const publishedCoursesCount = coursesList.filter((c) => c.isPublished && !c.isArchived).length

      setData({
        studentsTotal: studentsRes.meta?.total ?? studentsRes.data.length,
        coursesTotal: coursesRes.meta?.total ?? coursesList.length,
        coursesPublished: publishedCoursesCount,
        enquiries: enquiriesRes.data || [],
        demos: demosRes.data || [],
        demosTotal: demosRes.meta?.total ?? demosRes.data.length,
        events: eventsRes || [],
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard data'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  const newEnquiriesCount = data.enquiries.filter((e) => e.status === 'NEW').length
  const contactedEnquiriesCount = data.enquiries.filter((e) => e.status === 'CONTACTED').length
  const enrolledEnquiriesCount = data.enquiries.filter((e) => e.status === 'ENROLLED').length
  const pendingDemosCount = data.demos.filter((d) => d.status === 'PENDING').length
  const totalWorkshopRegistrations = data.events.reduce((acc, curr) => acc + (curr.registeredCount || 0), 0)

  if (loading) {
    return (
      <div className="space-y-6 w-full min-w-0 animate-pulse">
        <div className="h-32 rounded-2xl bg-[#101B3C]/90" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/80 h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 h-80" />
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 h-80" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto py-14 px-6 bg-white rounded-2xl border border-slate-200/80 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <WarningCircle size={24} weight="bold" />
        </div>
        <h3 className="text-base font-bold text-[#101B3C] font-display">Unable to Load Dashboard</h3>
        <p className="text-xs text-slate-500 mt-1.5">{error}</p>
        <button
          type="button"
          onClick={loadDashboardData}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>Try Again</span>
        </button>
      </div>
    )
  }

  const kpiCards = [
    {
      label: 'Registered Students',
      value: data.studentsTotal !== null ? data.studentsTotal.toLocaleString() : '0',
      note: 'Active learner profiles',
      icon: Users,
      iconBg: 'bg-[#EEF4FF] text-[#0056D2]',
      accent: 'border-t-[#0056D2]',
      tab: 'students' as AdminTab,
    },
    {
      label: 'Published Courses',
      value: String(data.coursesPublished ?? 0),
      total: `/ ${data.coursesTotal ?? 0} total`,
      note: 'Live in public catalog',
      icon: GraduationCap,
      iconBg: 'bg-emerald-50 text-emerald-700',
      accent: 'border-t-emerald-500',
      tab: 'courses' as AdminTab,
    },
    {
      label: 'New Inquiries',
      value: String(newEnquiriesCount),
      total: `/ ${data.enquiries.length} total`,
      note: newEnquiriesCount === 1 ? '1 awaiting callback' : `${newEnquiriesCount} awaiting callback`,
      icon: EnvelopeSimple,
      iconBg: 'bg-amber-50 text-amber-700',
      accent: 'border-t-[#FF9F1C]',
      tab: 'enquiries' as AdminTab,
    },
    {
      label: 'Pending Demos',
      value: String(pendingDemosCount),
      total: `/ ${data.demosTotal ?? 0} total`,
      note: '1-on-1 sessions to schedule',
      icon: CalendarCheck,
      iconBg: 'bg-indigo-50 text-indigo-700',
      accent: 'border-t-indigo-500',
      tab: 'demos' as AdminTab,
    },
  ]

  const totalEnquiries = data.enquiries.length || 1

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* ─── TOP ACADEMY SUMMARY BANNER ─── */}
      <section className="rounded-2xl bg-[#101B3C] text-white p-6 sm:p-7 relative overflow-hidden shadow-sm">
        <div
          className="pointer-events-none absolute -right-20 -top-24 w-72 h-72 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(21, 94, 239, 0.35), transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute right-28 -bottom-24 w-56 h-56 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255, 159, 28, 0.16), transparent 70%)' }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight">
              Academy Pulse
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {data.coursesPublished ?? 0} live courses, {newEnquiriesCount} new inquiries awaiting
              follow-up, and {pendingDemosCount} pending 1-on-1 demo requests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('courses')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0056D2] hover:bg-[#155EEF] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <Plus size={15} weight="bold" />
              <span>Manage Courses</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Review Leads</span>
              <ArrowRight size={14} weight="bold" />
            </button>

            <button
              type="button"
              onClick={loadDashboardData}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer"
              title="Refresh overview"
              aria-label="Refresh overview"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── INTERACTIVE KPI CARDS ─── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className={`group text-left bg-white rounded-2xl p-5 border border-slate-200/80 border-t-[3px] ${card.accent} shadow-2xs hover:shadow-md hover:border-slate-300/90 transition-all cursor-pointer flex flex-col justify-between gap-4`}
            >
              <div className="flex items-center justify-between gap-3 w-full">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl ${card.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon size={18} weight="duotone" />
                </div>
              </div>

              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-[28px] font-extrabold text-[#101B3C] font-display tabular-nums leading-none">
                    {card.value}
                  </span>
                  {card.total && (
                    <span className="text-xs font-medium text-slate-400 tabular-nums">{card.total}</span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{card.note}</span>
                  <ArrowRight
                    size={13}
                    weight="bold"
                    className="text-slate-300 group-hover:text-[#0056D2] group-hover:translate-x-0.5 transition-all"
                  />
                </div>
              </div>
            </button>
          )
        })}
      </section>

      {/* ─── MAIN INTERIOR WORKSPACE (7 + 5 SPLIT) ─── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (7 Cols): Admissions Pipeline & Recent Leads */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#101B3C] font-display">Admissions Pipeline</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Recent student inquiries and conversion stages
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs font-semibold text-[#0056D2] hover:text-[#00419e] inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View all</span>
              <ArrowRight size={13} weight="bold" />
            </button>
          </div>

          {/* Pipeline distribution bar */}
          <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-100 space-y-2.5">
            <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden flex">
              <div
                className="bg-[#FF9F1C] transition-all"
                style={{ width: `${(newEnquiriesCount / totalEnquiries) * 100}%` }}
                title={`New: ${newEnquiriesCount}`}
              />
              <div
                className="bg-[#0056D2] transition-all"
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
                <span className="w-2 h-2 rounded-full bg-[#FF9F1C]" />
                New ({newEnquiriesCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0056D2]" />
                Contacted ({contactedEnquiriesCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Enrolled ({enrolledEnquiriesCount})
              </span>
            </div>
          </div>

          {data.enquiries.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No admissions inquiries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.enquiries.slice(0, 5).map((enq) => {
                const isNew = enq.status === 'NEW'
                const isEnrolled = enq.status === 'ENROLLED'
                const isContacted = enq.status === 'CONTACTED'
                const initial = enq.fullName?.charAt(0).toUpperCase() || 'S'

                return (
                  <div
                    key={enq.id}
                    className="px-6 py-3.5 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#EEF4FF] text-[#0056D2] font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#101B3C] truncate">{enq.fullName}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {enq.course || 'General Counseling'} • {enq.phone}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        isNew
                          ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                          : isEnrolled
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                          : isContacted
                          ? 'bg-blue-50 text-[#0056D2] border border-blue-200/80'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {enq.status.charAt(0) + enq.status.slice(1).toLowerCase()}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right (5 Cols): Workshops & Shortcuts */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-[#101B3C] font-display">Workshops & Events</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {totalWorkshopRegistrations} total registrations
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('events')}
                className="text-xs font-semibold text-[#0056D2] hover:text-[#00419e] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Manage</span>
                <ArrowRight size={13} weight="bold" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {data.events.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  No workshops scheduled yet.
                </div>
              ) : (
                data.events.slice(0, 3).map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/50 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-[#0056D2] flex items-center justify-center shrink-0">
                        <CalendarBlank size={17} weight="duotone" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-[#101B3C] truncate">{evt.title}</h4>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                          <span
                            className={
                              evt.isPublished ? 'text-emerald-700 font-semibold' : 'text-slate-500 font-medium'
                            }
                          >
                            {evt.isPublished ? 'Live' : 'Draft'}
                          </span>
                          <span className="truncate">{evt.speakerName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-extrabold text-[#101B3C] font-display tabular-nums block">
                        {evt.registeredCount || 0}
                      </span>
                      <span className="text-[10px] text-slate-400">seats</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Shortcuts Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-500">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('audit-logs')}
                className="p-3 rounded-xl border border-slate-200/80 hover:border-[#0056D2]/30 hover:bg-[#EEF4FF]/50 text-left transition-all cursor-pointer group"
              >
                <ClockCounterClockwise
                  size={18}
                  className="text-slate-500 group-hover:text-[#0056D2] mb-1.5"
                />
                <div className="text-xs font-bold text-[#101B3C]">Audit Logs</div>
                <div className="text-[11px] text-slate-500">Recent activity</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('settings')}
                className="p-3 rounded-xl border border-slate-200/80 hover:border-[#0056D2]/30 hover:bg-[#EEF4FF]/50 text-left transition-all cursor-pointer group"
              >
                <Gear size={18} className="text-slate-500 group-hover:text-[#0056D2] mb-1.5" />
                <div className="text-xs font-bold text-[#101B3C]">Settings</div>
                <div className="text-[11px] text-slate-500">System config</div>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
