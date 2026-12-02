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
  SidebarSimple,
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
  }[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', icon: SquaresFour },
    ],
  },
  {
    title: 'Academics',
    items: [
      { id: 'courses', label: 'Courses', icon: GraduationCap },
      { id: 'students', label: 'Students', icon: Users },
    ],
  },
  {
    title: 'Admissions',
    items: [
      { id: 'enquiries', label: 'Inquiries & Leads', icon: EnvelopeSimple },
      { id: 'demos', label: '1-on-1 Demos', icon: CalendarCheck },
      { id: 'events', label: 'Workshops & Events', icon: CalendarBlank },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'audit-logs', label: 'Audit Logs', icon: ClockCounterClockwise },
      { id: 'settings', label: 'Settings', icon: Gear },
    ],
  },
]

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Operations Overview',
    subtitle: 'Live view of enrollments, course catalog, inquiries, and upcoming sessions.',
  },
  courses: {
    title: 'Course Studio',
    subtitle: 'Manage learning tracks, syllabi, pricing, and publication status.',
  },
  students: {
    title: 'Students & Enrollments',
    subtitle: 'View learner profiles, enrollment history, and grant course access.',
  },
  enquiries: {
    title: 'Inquiries & Leads',
    subtitle: 'Follow up on course inquiries and track counselor conversion stages.',
  },
  demos: {
    title: '1-on-1 Demo Requests',
    subtitle: 'Schedule counseling sessions, assign meeting links, and record notes.',
  },
  events: {
    title: 'Workshops & Events',
    subtitle: 'Create webinars, manage attendee capacity, and publish event details.',
  },
  'audit-logs': {
    title: 'Audit Logs',
    subtitle: 'Chronological record of administrative changes and sign-in activity.',
  },
  settings: {
    title: 'Platform Settings',
    subtitle: 'Review connected services, access policies, and workspace preferences.',
  },
}

function BrandMark() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M16 4C9.37 4 4 9.37 4 16C4 22.63 9.37 28 16 28C21.4 28 25.95 24.45 27.5 19.5"
        stroke="#155EEF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M27.8 13.5C27.2 9.8 24.6 6.8 21.2 5.2"
        stroke="#FF9F1C"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="15.5" cy="16" r="3.2" fill="#155EEF" />
      <circle cx="19.5" cy="12" r="1.8" fill="#FF9F1C" />
    </svg>
  )
}

export function AdminLayout({
  currentTab,
  setCurrentTab,
  user,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const activeHeader = TAB_TITLES[currentTab] || {
    title: 'Admin Portal',
    subtitle: 'Manage courses, students, and admissions.',
  }

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'Super Admin'
      : user?.role === 'ADMIN'
      ? 'Administrator'
      : user?.role === 'EDITOR'
      ? 'Editor'
      : 'Staff'

  const renderNavItems = (isCollapsed: boolean, closeMobile?: () => void) => (
    <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Admin navigation">
      {NAV_SECTIONS.map((section) => (
        <div key={section.title} className="space-y-1">
          {!isCollapsed && (
            <span className="px-3 pb-1 block text-[11px] font-semibold text-slate-400">
              {section.title}
            </span>
          )}

          <div className="space-y-0.5">
            {section.items.map((item) => {
              const isActive = currentTab === item.id
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  type="button"
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => {
                    setCurrentTab(item.id)
                    closeMobile?.()
                  }}
                  className={`group w-full flex items-center ${
                    isCollapsed ? 'justify-center px-2.5' : 'justify-start px-3'
                  } py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer relative ${
                    isActive
                      ? 'bg-[#EEF4FF] text-[#0056D2] font-semibold'
                      : 'text-slate-600 hover:text-[#101B3C] hover:bg-slate-100/80'
                  }`}
                >
                  {isActive && !isCollapsed && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#0056D2]" />
                  )}

                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      size={18}
                      weight={isActive ? 'fill' : 'regular'}
                      className={`shrink-0 transition-colors ${
                        isActive ? 'text-[#0056D2]' : 'text-slate-400 group-hover:text-slate-700'
                      }`}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen w-full flex bg-[#F4F7FB] font-inter text-[#101B3C] antialiased">
      {/* ─── DESKTOP LIGHT ARCHITECTURAL SIDEBAR ───────────────────── */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200/80 select-none transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 border-b border-slate-200/70 flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            className="flex items-center gap-2.5 cursor-pointer text-left min-w-0"
            title="Go to Overview"
          >
            <BrandMark />
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-display font-extrabold text-[17px] tracking-tight text-[#101B3C] leading-none block">
                  CareerCatch
                </span>
                <span className="text-[11px] font-medium text-slate-400 block mt-0.5">
                  Admin Portal
                </span>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <SidebarSimple size={18} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="w-full py-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <SidebarSimple size={18} />
            </button>
          </div>
        )}

        {renderNavItems(collapsed)}

        {/* User Profile Footer */}
        <div className="p-3 border-t border-slate-200/70 bg-slate-50/70">
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between gap-2.5'
            } p-1.5 rounded-xl`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#101B3C] text-white font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden ring-2 ring-blue-100">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user?.name?.charAt(0).toUpperCase() || 'A'
                )}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#101B3C] block truncate">
                    {user?.name || 'Administrator'}
                  </span>
                  <span className="text-[11px] text-slate-500 block truncate">
                    {roleLabel}
                  </span>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={onLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                title="Sign out"
                aria-label="Sign out"
              >
                <SignOut size={17} weight="bold" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ─── MOBILE DRAWER ─────────────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#101B3C]/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 bg-white text-[#101B3C] flex flex-col h-full shadow-2xl z-10 border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display font-extrabold text-[17px] tracking-tight text-[#101B3C]">
                  CareerCatch
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            {renderNavItems(false, () => setMobileMenuOpen(false))}

            <div className="p-4 border-t border-slate-200/70 bg-slate-50 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-bold text-[#101B3C] block truncate">
                  {user?.name || 'Administrator'}
                </span>
                <span className="text-[11px] text-slate-500 block truncate">
                  {user?.email || 'admin@careercatch.in'}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                aria-label="Sign out"
              >
                <SignOut size={17} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN WORKSPACE ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 w-full overflow-hidden">
        <header className="h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <List size={20} weight="bold" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[#101B3C] tracking-tight font-display truncate">
                {activeHeader.title}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                {activeHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF4FF] text-[#0056D2] text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0056D2]" />
              {roleLabel}
            </span>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              title="Sign out"
            >
              <SignOut size={15} weight="bold" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto w-full min-w-0">
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  )
}
