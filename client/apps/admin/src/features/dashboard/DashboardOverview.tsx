import { useEffect, useState } from 'react'
import { adminApi, type PaginatedResult } from '../../services/adminApi'
import type { AdminTab } from '../../components/layout/AdminLayout'
import type { Event, Enquiry, Course, DemoRequest } from '@careercatch/shared-types'
import {
  Users,
  GraduationCap,
  EnvelopeSimple,
  CalendarCheck,
  CalendarBlank,
  ArrowRight,
  Clock,
  WarningCircle,
  ArrowClockwise,
  CheckCircle,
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
  eventsTotal: number | null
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
    eventsTotal: null,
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
      const publishedCoursesCount = coursesList.filter((c) => c.isPublished).length

      setData({
        studentsTotal: studentsRes.meta?.total ?? studentsRes.data.length,
        coursesTotal: coursesRes.meta?.total ?? coursesList.length,
        coursesPublished: publishedCoursesCount,
        enquiries: enquiriesRes.data || [],
        demos: demosRes.data || [],
        demosTotal: demosRes.meta?.total ?? demosRes.data.length,
        events: eventsRes || [],
        eventsTotal: eventsRes.length,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve administrative data'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  // Derived metrics from real records
  const newEnquiriesCount = data.enquiries.filter((e) => e.status === 'NEW').length
  const pendingDemosCount = data.demos.filter((d) => d.status === 'PENDING').length
  const totalWorkshopRegistrations = data.events.reduce((acc, curr) => acc + (curr.registeredCount || 0), 0)

  if (loading) {
    return (
      <div className="space-y-6 w-full min-w-0 animate-pulse">
        {/* Skeleton Top Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs h-32 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="w-24 h-4 bg-slate-200 rounded" />
                <div className="w-8 h-8 bg-slate-100 rounded-lg" />
              </div>
              <div>
                <div className="w-16 h-7 bg-slate-200 rounded" />
                <div className="w-32 h-3 bg-slate-100 rounded mt-2" />
              </div>
            </div>
          ))}
        </div>

        {/* Skeleton Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs h-80" />
          <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs h-80" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center">
        <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <WarningCircle size={24} weight="bold" />
        </div>
        <h3 className="text-base font-bold text-slate-900 font-display">Data Synchronization Error</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{error}</p>
        <button
          onClick={loadDashboardData}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>Retry Connection</span>
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Informational Gated Scope Callout */}
      <div className="px-4 py-3 rounded-xl bg-blue-50/70 border border-blue-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-blue-900">
          <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
          <span>
            <strong className="font-semibold">Operational Mode:</strong> Financial revenue metrics are excluded in Phase 1 per payment gate policy. Displaying live operational indicators from database records.
          </span>
        </div>
        <button
          onClick={loadDashboardData}
          className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <ArrowClockwise size={13} weight="bold" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Enrolled Students */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Registered Students
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Users size={17} weight="bold" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 font-display">
              {data.studentsTotal !== null ? data.studentsTotal.toLocaleString() : '—'}
            </div>
            <span className="text-[11px] font-medium text-slate-500 mt-0.5 block">
              Active learner profiles
            </span>
          </div>
        </div>

        {/* KPI 2: Published Courses */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Course Catalog
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <GraduationCap size={17} weight="bold" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 font-display">
              {data.coursesPublished !== null ? data.coursesPublished : '0'}{' '}
              <span className="text-xs font-normal text-slate-400">/ {data.coursesTotal || 0} total</span>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 mt-0.5 block">
              Live on storefront
            </span>
          </div>
        </div>

        {/* KPI 3: Inquiries & Leads */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Admissions Leads
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <EnvelopeSimple size={17} weight="bold" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 font-display">
              {newEnquiriesCount}{' '}
              <span className="text-xs font-normal text-slate-400">/ {data.enquiries.length} total</span>
            </div>
            <span className="text-[11px] font-medium text-amber-700 mt-0.5 block">
              {newEnquiriesCount === 1 ? '1 new inquiry pending callback' : `${newEnquiriesCount} inquiries pending callback`}
            </span>
          </div>
        </div>

        {/* KPI 4: 1-on-1 Academic Demos */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              1-on-1 Demo Requests
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <CalendarCheck size={17} weight="bold" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 font-display">
              {pendingDemosCount}{' '}
              <span className="text-xs font-normal text-slate-400">/ {data.demosTotal || 0} total</span>
            </div>
            <span className="text-[11px] font-medium text-purple-700 mt-0.5 block">
              Awaiting session scheduling
            </span>
          </div>
        </div>
      </div>

      {/* Secondary Operational Summary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 spans): Recent Inquiries Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between overflow-hidden">
          <div>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-display">Recent Admissions Leads</h3>
                <p className="text-[11px] text-slate-500">Live submissions from website interest forms</p>
              </div>
              <button
                onClick={() => onNavigateTab('enquiries')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>View all leads</span>
                <ArrowRight size={13} weight="bold" />
              </button>
            </div>

            {data.enquiries.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No admissions inquiries recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100">
                      <th className="py-2.5 px-6">Candidate</th>
                      <th className="py-2.5 px-4">Contact</th>
                      <th className="py-2.5 px-4">Program Interest</th>
                      <th className="py-2.5 px-6 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.enquiries.slice(0, 5).map((enq) => {
                      const isNew = enq.status === 'NEW'
                      const isEnrolled = enq.status === 'ENROLLED'
                      const isContacted = enq.status === 'CONTACTED'
                      return (
                        <tr key={enq.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-6">
                            <span className="font-semibold text-slate-900 block truncate">{enq.fullName}</span>
                            <span className="text-[11px] text-slate-400 block truncate">{enq.email}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{enq.phone}</td>
                          <td className="py-3 px-4 text-slate-700 truncate max-w-[180px]">
                            {enq.course || 'General Tech Counseling'}
                          </td>
                          <td className="py-3 px-6 text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${
                                isNew
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : isEnrolled
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isContacted
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {enq.status}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[11px] text-slate-500">
            <span>Showing top 5 latest inquiries</span>
            <span className="font-medium text-slate-600">{data.enquiries.length} total leads recorded</span>
          </div>
        </div>

        {/* Right Column: Events & Workshop Summary Card */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between overflow-hidden">
          <div>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-display">Workshops & Events</h3>
                <p className="text-[11px] text-slate-500">Registered attendee participation</p>
              </div>
              <button
                onClick={() => onNavigateTab('events')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Manage</span>
                <ArrowRight size={13} weight="bold" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <CalendarBlank size={20} weight="bold" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Total Registrations</span>
                    <span className="text-[11px] text-slate-500">Across all active batches</span>
                  </div>
                </div>
                <span className="text-xl font-extrabold text-slate-900 font-display">
                  {totalWorkshopRegistrations}
                </span>
              </div>

              {/* Event items preview */}
              <div className="mt-4 space-y-3">
                {data.events.slice(0, 3).map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors bg-slate-50/40 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                            evt.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {evt.isPublished ? 'LIVE' : 'DRAFT'}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate">{evt.speakerName}</span>
                      </div>
                      <h4 className="font-semibold text-slate-900 truncate">{evt.title}</h4>
                    </div>
                    <span className="font-bold text-blue-600 text-xs shrink-0">
                      {evt.registeredCount || 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 text-[11px] text-slate-500 flex items-center justify-between">
            <span>{data.events.length} workshops listed</span>
            <button
              onClick={() => onNavigateTab('events')}
              className="text-blue-600 hover:underline font-semibold cursor-pointer"
            >
              + Create Event
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
