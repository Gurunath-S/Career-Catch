import { useState, type ReactNode } from 'react'
import {
  SquaresFour,
  GraduationCap,
  Users,
  EnvelopeSimple,
  CalendarCheck,
  CalendarBlank,
  ClockCounterClockwise,
  Gear,
  SignOut,
  List,
  X,
  ShieldCheck,
  Circle,
  Database,
} from '@phosphor-icons/react'
import type { AdminUser } from '../../services/adminApi'

export type AdminTab =
  | 'overview'
  | 'courses'
  | 'students'
  | 'enquiries'
  | 'demos'
  | 'events'
  | 'audit-logs'
  | 'settings'

interface AdminLayoutProps {
  currentTab: AdminTab
  setCurrentTab: (tab: AdminTab) => void
  user: AdminUser | null
  onLogout: () => void
  children: ReactNode
}

interface NavSection {
  title: string
  items: {
    id: AdminTab
    label: string
    icon: typeof SquaresFour
    badge?: string
  }[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'CORE CONSOLE',
    items: [
      { id: 'overview', label: 'Executive Overview', icon: SquaresFour },
    ],
  },
  {
    title: 'CATALOG & LEARNERS',
    items: [
      { id: 'courses', label: 'Course Studio', icon: GraduationCap },
      { id: 'students', label: 'Students & Ledger', icon: Users },
    ],
  },
  {
    title: 'ENGAGEMENT & PIPELINE',
    items: [
      { id: 'enquiries', label: 'Inquiries & Leads', icon: EnvelopeSimple },
      { id: 'demos', label: '1-on-1 Demos', icon: CalendarCheck },
      { id: 'events', label: 'Events & Workshops', icon: CalendarBlank },
    ],
  },
  {
    title: 'GOVERNANCE',
    items: [
      { id: 'audit-logs', label: 'Audit Logs', icon: ClockCounterClockwise, badge: 'Phase 5' },
      { id: 'settings', label: 'Settings', icon: Gear, badge: 'Soon' },
    ],
  },
]

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Executive Operations Overview',
    subtitle: 'Real-time telemetry, learner admissions pipeline, and academic operational metrics.',
  },
  courses: {
    title: 'Course Catalog & Curriculum Studio',
    subtitle: 'Manage learning tracks, module syllabi, streaming lessons, and soft-retire archival governance.',
  },
  students: {
    title: 'Student Directory & Enrolment Ledger',
    subtitle: 'Track registered learners, inspect academic audit profiles, and grant counselor admissions.',
  },
  enquiries: {
    title: 'Admissions Inquiries & Leads Pipeline',
    subtitle: 'Review student inquiry forms, log counselor phone interactions, and advance conversion stages.',
  },
  demos: {
    title: '1-on-1 Academic Demo Requests',
    subtitle: 'Coordinate personalized counseling sessions, assign meeting links, and record evaluations.',
  },
  events: {
    title: 'Masterclasses & Event Workshops',
    subtitle: 'Schedule technical webinars, manage registration limits, and broadcast meeting links.',
  },
  'audit-logs': {
    title: 'Governance & Security Audit Logs',
    subtitle: 'Immutable record of administrative operations, role changes, and system access.',
  },
  settings: {
    title: 'Platform & Organization Settings',
    subtitle: 'Configure operational parameters, API integrations, and notification channels.',
  },
}

export function AdminLayout({
  currentTab,
  setCurrentTab,
  user,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const activeHeader = TAB_TITLES[currentTab] || {
    title: 'Admin Command Center',
    subtitle: 'Platform management and administrative controls.',
  }

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'Super Administrator'
      : user?.role === 'ADMIN'
      ? 'Administrator'
      : user?.role === 'EDITOR'
      ? 'Content Editor'
      : 'Operator'

  return (
    <div className="min-h-screen w-full flex bg-[#F8FAFC] font-inter text-slate-800 antialiased">
      {/* ─── DESKTOP PERSISTENT SIDEBAR ────────────────────────────── */}
      <aside className="hidden lg:flex w-64 xl:w-72 bg-[#0B0F19] text-slate-300 flex-col shrink-0 border-r border-slate-800/80 select-none">
        {/* Brand Banner */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-base font-display shadow-sm shadow-blue-500/20">
              C
            </div>
            <div>
              <span className="text-sm font-extrabold text-white tracking-tight font-display block">
                Career<span className="text-amber-400">Catch</span>
              </span>
              <span className="text-[10px] text-slate-400 tracking-wider block font-mono">
                COMMAND CENTER
              </span>
            </div>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="System Live" />
        </div>

        {/* Categorized Navigation Tree */}
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          {NAV_SECTIONS.map((section, idx) => (
            <div key={idx} className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 block">
                {section.title}
              </span>

              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = currentTab === item.id
                  const Icon = item.icon

                  return (
                    <button
                      key={item.id}
                      onClick={() => setCurrentTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
                        isActive
                          ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-xs'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon
                          size={17}
                          weight={isActive ? 'bold' : 'regular'}
                          className={isActive ? 'text-blue-400' : 'text-slate-400'}
                        />
                        <span>{item.label}</span>
                      </div>

                      {item.badge && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase tracking-wider">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Operator Profile Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 border border-slate-700 shadow-xs overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() || 'A'
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-xs font-bold text-white block truncate">
                {user?.name || 'Administrator'}
              </span>
              <span className="text-[10px] text-slate-400 block truncate font-mono">
                {user?.email || 'admin@careercatch.in'}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ─── MOBILE DRAWER OVERLAY ─────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 bg-[#0B0F19] text-slate-300 flex flex-col h-full shadow-2xl z-10">
            <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
              <span className="text-sm font-extrabold text-white font-display">
                Career<span className="text-amber-400">Catch</span>
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {NAV_SECTIONS.map((section, idx) => (
                <div key={idx} className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 block">
                    {section.title}
                  </span>
                  {section.items.map((item) => {
                    const isActive = currentTab === item.id
                    const Icon = item.icon
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setCurrentTab(item.id)
                          setMobileMenuOpen(false)
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                          isActive
                            ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        <Icon size={17} weight={isActive ? 'bold' : 'regular'} />
                        <span>{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN CONTENT VIEWPORT (100% FULL WIDTH) ────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 w-full overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-[0_1px_2px_rgba(0,0,0,0.02)] w-full">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <List size={20} weight="bold" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 tracking-tight font-display truncate">
                {activeHeader.title}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate mt-0.5">
                {activeHeader.subtitle}
              </p>
            </div>
          </div>

          {/* Right: Operational Status Pill + Role Indicator + Sign Out */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-[10px] font-mono text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>LIVE CONNECTED • POSTGRES 16</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200/70 text-[11px] font-semibold text-blue-700">
              <ShieldCheck size={14} className="text-blue-600" weight="bold" />
              <span>{roleLabel}</span>
            </div>

            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              title="End active administrator session"
            >
              <SignOut size={15} weight="bold" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Dynamic Workspace Container — 100% Full Width across all monitors */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto w-full min-w-0">
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  )
}
