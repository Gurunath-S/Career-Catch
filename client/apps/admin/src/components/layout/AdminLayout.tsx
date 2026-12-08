import { useState, useEffect, useRef, type ReactNode } from 'react'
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
  Bell,
  CaretDown,
  Globe,
  Briefcase,
} from '@phosphor-icons/react'
import { adminApi, type AdminUser } from '../../services/adminApi'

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
  headerTitleOverride?: string | null
  user: AdminUser | null
  onLogout: () => void
  children: ReactNode
}

interface NavItem {
  id: AdminTab
  label: string
  icon: typeof SquaresFour
}

const MAIN_MENU_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Dashboard', icon: SquaresFour },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'courses', label: 'Courses', icon: GraduationCap },
]

const ADMISSIONS_SUB_ITEMS: NavItem[] = [
  { id: 'enquiries', label: 'Inquiries & Leads', icon: EnvelopeSimple },
  { id: 'demos', label: '1-on-1 Demos', icon: CalendarCheck },
  { id: 'events', label: 'Workshops & Events', icon: CalendarBlank },
]

const OTHER_DIRECT_ITEMS: NavItem[] = [
  { id: 'audit-logs', label: 'Audit Logs', icon: ClockCounterClockwise },
  { id: 'settings', label: 'Settings', icon: Gear },
]

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Dashboard',
  courses: 'Courses',
  students: 'Students & Enrollments',
  enquiries: 'Inquiries & Leads',
  demos: '1-on-1 Demo Requests',
  events: 'Workshops & Events',
  'audit-logs': 'Audit Logs',
  settings: 'Platform Settings',
}

function BrandMark() {
  return (
    <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#1677FF]/30">
      <svg
        width="20"
        height="20"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M16 5C9.92 5 5 9.92 5 16C5 22.08 9.92 27 16 27C21.02 27 25.25 23.64 26.57 19.05"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M26.8 13.4C26.2 9.9 23.7 7.1 20.4 5.7"
          stroke="#FFD166"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3" fill="white" />
      </svg>
    </div>
  )
}

export function AdminLayout({
  currentTab,
  setCurrentTab,
  headerTitleOverride,
  user,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [admissionsOpen, setAdmissionsOpen] = useState(true)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [alertsCount, setAlertsCount] = useState({ newEnquiries: 0, pendingDemos: 0 })

  const profileMenuRef = useRef<HTMLDivElement>(null)
  const notifMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    async function loadNotificationCounts() {
      try {
        const [enqRes, demoRes] = await Promise.all([
          adminApi.listEnquiries().catch(() => ({ data: [] })),
          adminApi.listDemos().catch(() => ({ data: [] })),
        ])
        if (!active) return
        setAlertsCount({
          newEnquiries: (enqRes.data || []).filter((e) => e.status === 'NEW').length,
          pendingDemos: (demoRes.data || []).filter((d) => d.status === 'PENDING').length,
        })
      } catch {
        // Silent fallback
      }
    }
    loadNotificationCounts()
    return () => {
      active = false
    }
  }, [currentTab])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false)
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const activeHeaderTitle = headerTitleOverride || TAB_TITLES[currentTab] || 'Admin Portal'

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'Super Admin'
      : user?.role === 'ADMIN'
      ? 'Administrator'
      : user?.role === 'EDITOR'
      ? 'Editor'
      : 'Staff'

  const totalPendingAlerts = alertsCount.newEnquiries + alertsCount.pendingDemos

  const handleSelectTab = (tab: AdminTab, closeMobile?: () => void) => {
    setCurrentTab(tab)
    closeMobile?.()
  }

  const renderNavButton = (
    item: NavItem,
    isCollapsed: boolean,
    closeMobile?: () => void,
    nested = false
  ) => {
    const isActive = currentTab === item.id
    const Icon = item.icon

    return (
      <button
        key={item.id}
        type="button"
        title={isCollapsed ? item.label : undefined}
        onClick={() => handleSelectTab(item.id, closeMobile)}
        className={`group w-full flex items-center ${
          isCollapsed ? 'justify-center px-2.5' : nested ? 'justify-start pl-4 pr-3' : 'justify-start px-3.5'
        } py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
          isActive
            ? 'bg-[#1677FF] text-white font-semibold shadow-sm shadow-[#1677FF]/25'
            : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-100/80'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            size={18}
            weight={isActive ? 'fill' : 'regular'}
            className={`shrink-0 transition-colors ${
              isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'
            }`}
          />
          {!isCollapsed && <span className="truncate">{item.label}</span>}
        </span>
      </button>
    )
  }

  const renderSidebarBody = (isCollapsed: boolean, closeMobile?: () => void) => (
    <div className="flex-1 flex flex-col min-h-0">
      <nav
        className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5"
        aria-label="Admin navigation"
      >
        {/* Main Menu */}
        <div className="space-y-1.5">
          {!isCollapsed && (
            <span className="px-3 pb-0.5 block text-[11px] font-medium text-slate-400">
              Main Menu
            </span>
          )}
          <div className="space-y-1">
            {MAIN_MENU_ITEMS.map((item) => renderNavButton(item, isCollapsed, closeMobile))}
          </div>
        </div>

        {/* Other Menu */}
        <div className="space-y-1.5">
          {!isCollapsed && (
            <span className="px-3 pb-0.5 block text-[11px] font-medium text-slate-400">
              Other Menu
            </span>
          )}

          {/* Collapsible Admissions Group */}
          {!isCollapsed ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setAdmissionsOpen((prev) => !prev)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Briefcase size={18} className="shrink-0 text-slate-400" />
                  <span className="truncate">Admissions</span>
                </span>
                <CaretDown
                  size={14}
                  weight="bold"
                  className={`text-slate-400 transition-transform duration-150 ${
                    admissionsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {admissionsOpen && (
                <div className="pl-2 space-y-1">
                  {ADMISSIONS_SUB_ITEMS.map((item) =>
                    renderNavButton(item, false, closeMobile, true)
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              {ADMISSIONS_SUB_ITEMS.map((item) => renderNavButton(item, true, closeMobile))}
            </div>
          )}

          {/* Direct Secondary Items */}
          <div className="space-y-1 pt-0.5">
            {OTHER_DIRECT_ITEMS.map((item) => renderNavButton(item, isCollapsed, closeMobile))}
          </div>
        </div>
      </nav>

      {/* Bottom Utility Links & Soft Red Logout Button */}
      <div className="px-3.5 pb-4 pt-3 border-t border-slate-100 space-y-1.5">
        <a
          href="http://localhost:3000"
          target="_blank"
          rel="noreferrer"
          title={isCollapsed ? 'Student Portal' : undefined}
          className={`w-full flex items-center ${
            isCollapsed ? 'justify-center px-2.5' : 'justify-start px-3.5'
          } py-2 rounded-xl text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Globe size={18} className="shrink-0 text-slate-400" />
            {!isCollapsed && <span className="truncate">Student Portal</span>}
          </span>
        </a>

        <button
          type="button"
          title={isCollapsed ? 'Messages & Leads' : undefined}
          onClick={() => handleSelectTab('enquiries', closeMobile)}
          className={`w-full flex items-center ${
            isCollapsed ? 'justify-center px-2.5' : 'justify-between px-3.5'
          } py-2 rounded-xl text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <EnvelopeSimple size={18} className="shrink-0 text-slate-400" />
            {!isCollapsed && <span className="truncate">Messages</span>}
          </span>
          {!isCollapsed && alertsCount.newEnquiries > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-[#1677FF] text-[10px] font-bold">
              {alertsCount.newEnquiries}
            </span>
          )}
        </button>

        <div className="pt-1.5">
          <button
            type="button"
            title={isCollapsed ? 'Logout' : undefined}
            onClick={onLogout}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2.5' : 'justify-start px-3.5'
            } py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[13px] font-semibold transition-colors cursor-pointer`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <SignOut size={18} weight="bold" className="shrink-0" />
              {!isCollapsed && <span>Logout</span>}
            </span>
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen w-full flex bg-[#F4F7FB] text-slate-900 antialiased">
      {/* ─── DESKTOP SIDEBAR ─────────────────────────────────────────── */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200/75 select-none transition-[width] duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[78px]' : 'w-[248px]'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-[68px] flex items-center shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            className="flex items-center gap-2.5 cursor-pointer text-left min-w-0"
            title="Go to Dashboard"
          >
            <BrandMark />
            {!collapsed && (
              <span className="font-bold text-[19px] tracking-tight text-slate-900 leading-none truncate">
                CareerCatch
              </span>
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
              <SidebarSimple size={17} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="px-3 pb-2 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="w-full py-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <SidebarSimple size={17} />
            </button>
          </div>
        )}

        {renderSidebarBody(collapsed)}
      </aside>

      {/* ─── MOBILE DRAWER ───────────────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 bg-white text-slate-900 flex flex-col h-full shadow-2xl z-10 border-r border-slate-200">
            <div className="h-[68px] px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-bold text-[18px] tracking-tight text-slate-900">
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

            {renderSidebarBody(false, () => setMobileMenuOpen(false))}
          </div>
        </div>
      )}

      {/* ─── MAIN WORKSPACE ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="h-[68px] bg-white/95 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-7 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <List size={20} weight="bold" />
            </button>

            <h1 className="text-lg sm:text-[21px] font-bold text-slate-900 tracking-tight truncate">
              {activeHeaderTitle}
            </h1>
          </div>

          {/* Right Header Controls matching reference */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab('enquiries')}
              className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Inquiries & Leads"
              aria-label="Inquiries and leads"
            >
              <EnvelopeSimple size={19} />
              {alertsCount.newEnquiries > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#1677FF] ring-2 ring-white" />
              )}
            </button>

            {/* Notifications Popover */}
            <div className="relative" ref={notifMenuRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={19} />
                {totalPendingAlerts > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200/80 shadow-xl py-3 z-50">
                  <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Pending Actions</span>
                    <span className="text-[11px] font-semibold text-[#1677FF]">
                      {totalPendingAlerts} open
                    </span>
                  </div>
                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false)
                        setCurrentTab('enquiries')
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-xs text-slate-700 font-medium">New Inquiries</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                        {alertsCount.newEnquiries}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false)
                        setCurrentTab('demos')
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-xs text-slate-700 font-medium">Pending 1-on-1 Demos</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-[#1677FF]">
                        {alertsCount.pendingDemos}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCurrentTab('settings')}
              className="hidden sm:inline-flex p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Platform Settings"
              aria-label="Platform settings"
            >
              <Gear size={19} />
            </button>

            <div className="h-6 w-px bg-slate-200/80 hidden sm:block mx-0.5" />

            {/* Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer text-left"
              >
                <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden ring-2 ring-slate-100">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    user?.name?.charAt(0).toUpperCase() || 'A'
                  )}
                </div>

                <div className="hidden sm:block min-w-0 max-w-[130px]">
                  <span className="text-[13px] font-bold text-slate-900 block truncate leading-tight">
                    {user?.name || 'Administrator'}
                  </span>
                  <span className="text-[11px] text-slate-400 block truncate leading-tight mt-0.5">
                    {roleLabel}
                  </span>
                </div>

                <CaretDown size={13} weight="bold" className="text-slate-400 hidden sm:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200/80 shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-900 block truncate">
                      {user?.name || 'Administrator'}
                    </span>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {user?.email}
                    </span>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        setCurrentTab('settings')
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Gear size={15} className="text-slate-400" />
                      <span>Platform Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        onLogout()
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <SignOut size={15} weight="bold" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 w-full min-w-0">
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  )
}
