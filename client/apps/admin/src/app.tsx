import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Toaster } from 'sonner'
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
import { adminApi, AdminApiError, type AdminUser } from './services/adminApi'
import { showToast } from './lib/toast'

export function App() {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [currentTab, setCurrentTab] = useState<AdminTab>('overview')
  const [headerTitleOverride, setHeaderTitleOverride] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const handleUnauthorizedError = (error: unknown) => {
      if (error instanceof AdminApiError && error.status === 401) {
        setUser((prev) => {
          if (prev) {
            showToast.error('Your admin session expired. Please sign in again.')
          }
          return null
        })
        queryClient.clear()
      }
    }

    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') {
        handleUnauthorizedError(event.action.error)
      }
    })

    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action?.type === 'error') {
        handleUnauthorizedError(event.action.error)
      }
    })

    return () => {
      unsubscribeQueries()
      unsubscribeMutations()
    }
  }, [queryClient])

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

  const handleSelectTab = (tab: AdminTab) => {
    setHeaderTitleOverride(null)
    setCurrentTab(tab)
  }

  const handleLogout = async () => {
    try {
      await adminApi.logout()
      showToast.success('Signed out successfully.')
    } catch {
      // Handled silently
    } finally {
      queryClient.clear()
      setUser(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#1677FF] flex items-center justify-center font-bold text-white text-lg animate-pulse shadow-sm shadow-[#1677FF]/30">
          C
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Verifying administrator credentials...
        </span>
      </div>
    )
  }

  const toaster = (
    <Toaster
      position="top-right"
      richColors
      closeButton
      duration={3500}
      toastOptions={{
        style: {
          borderRadius: '14px',
          fontSize: '13px',
          fontWeight: 600,
        },
      }}
    />
  )

  if (!user) {
    return (
      <>
        {toaster}
        <AdminLogin
          onLoginSuccess={(loggedInUser) => {
            queryClient.clear()
            setUser(loggedInUser)
            showToast.success(`Welcome back, ${loggedInUser.name || 'Admin'}!`)
          }}
        />
      </>
    )
  }

  return (
    <>
      {toaster}
      <AdminLayout
      currentTab={currentTab}
      setCurrentTab={handleSelectTab}
      headerTitleOverride={headerTitleOverride}
      user={user}
      onLogout={handleLogout}
    >
      {currentTab === 'overview' && (
        <DashboardOverview onNavigateTab={handleSelectTab} />
      )}

      {currentTab === 'events' && <EventsList />}

      {currentTab === 'enquiries' && (
        <EnquiriesList onHeaderTitleChange={setHeaderTitleOverride} />
      )}

      {currentTab === 'courses' && <CoursesList />}

      {currentTab === 'students' && (
        <StudentsDirectory onHeaderTitleChange={setHeaderTitleOverride} />
      )}

      {currentTab === 'demos' && (
        <DemosList onHeaderTitleChange={setHeaderTitleOverride} />
      )}

      {currentTab === 'audit-logs' && <AuditLogsList />}

      {currentTab === 'settings' && <PlatformSettings currentUser={user} />}
    </AdminLayout>
    </>
  )
}
