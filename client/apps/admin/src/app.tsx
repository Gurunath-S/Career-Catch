import { useState, useEffect } from 'react'
import { AdminLogin } from './features/auth/AdminLogin'
import { AdminLayout, type AdminTab } from './components/layout/AdminLayout'
import { DashboardOverview } from './features/dashboard/DashboardOverview'
import { EventsList } from './features/events/EventsList'
import { EnquiriesList } from './features/enquiries/EnquiriesList'
import { CoursesList } from './features/courses/CoursesList'
import { StudentsDirectory } from './features/students/StudentsDirectory'
import { DemosList } from './features/demos/DemosList'
import { AuditLogsList } from './features/audit/AuditLogsList'
import { PlatformSettings } from './features/settings/PlatformSettings'
import { adminApi, type AdminUser } from './services/adminApi'
import {
  GraduationCap,
  Users,
  CalendarCheck,
  ClockCounterClockwise,
  Gear,
} from '@phosphor-icons/react'

export function App() {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [currentTab, setCurrentTab] = useState<AdminTab>('overview')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function verifySession() {
      try {
        const currentUser = await adminApi.getMe()
        setUser(currentUser)
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    verifySession()
  }, [])

  const handleLogout = async () => {
    try {
      await adminApi.logout()
    } catch {
      // Handled silently
    } finally {
      setUser(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white text-lg font-display animate-pulse shadow-sm">
          C
        </div>
        <span className="text-xs font-semibold text-slate-500 font-inter">
          Verifying administrator credentials...
        </span>
      </div>
    )
  }

  if (!user) {
    return <AdminLogin onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />
  }

  return (
    <AdminLayout
      currentTab={currentTab}
      setCurrentTab={setCurrentTab}
      user={user}
      onLogout={handleLogout}
    >
      {currentTab === 'overview' && (
        <DashboardOverview onNavigateTab={setCurrentTab} />
      )}

      {currentTab === 'events' && <EventsList />}

      {currentTab === 'enquiries' && <EnquiriesList />}

      {currentTab === 'courses' && <CoursesList />}

      {currentTab === 'students' && <StudentsDirectory />}

      {currentTab === 'demos' && <DemosList />}

      {currentTab === 'audit-logs' && <AuditLogsList />}

      {currentTab === 'settings' && <PlatformSettings currentUser={user} />}
    </AdminLayout>
  )
}
