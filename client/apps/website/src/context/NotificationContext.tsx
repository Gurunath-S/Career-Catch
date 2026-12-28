'use client'

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { showToast } from '@/lib/toast'

export type NotificationType = 'success' | 'info' | 'course' | 'certificate' | 'announcement'

export interface NotificationItem {
  id: string
  title: string
  message: string
  type: NotificationType
  timestamp: string
  read: boolean
  link?: string
}

interface NotificationContextType {
  notifications: NotificationItem[]
  unreadCount: number
  addNotification: (
    item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'> & {
      id?: string
      timestamp?: string
      read?: boolean
      showToastNotification?: boolean
    }
  ) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  removeNotification: (id: string) => void
  clearAll: () => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-welcome',
    title: 'Welcome to CareerCatch!',
    message: 'Set up your learning goals and career preferences in your profile to tailor your course recommendations.',
    type: 'info',
    timestamp: 'Just now',
    read: false,
    link: '/student/profile',
  },
  {
    id: 'notif-admissions',
    title: 'Upcoming Batch Admissions Open',
    message: 'Explore our industry-mentored programs in Full Stack, AI & Cloud Engineering.',
    type: 'announcement',
    timestamp: '1 day ago',
    read: false,
    link: '/courses',
  },
]

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useStudentAuth()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [mounted, setMounted] = useState(false)

  const storageKey = `careercatch_notifications_${user?.id || 'guest'}`

  // Load from localStorage on mount or when user changes
  useEffect(() => {
    setMounted(true)
    if (typeof window === 'undefined') return

    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotifications(parsed)
          return
        }
      }
      // Fallback defaults
      setNotifications(DEFAULT_NOTIFICATIONS)
      localStorage.setItem(storageKey, JSON.stringify(DEFAULT_NOTIFICATIONS))
    } catch {
      setNotifications(DEFAULT_NOTIFICATIONS)
    }
  }, [storageKey])

  // Sync to localStorage
  const saveToStorage = useCallback(
    (items: NotificationItem[]) => {
      if (typeof window === 'undefined') return
      try {
        localStorage.setItem(storageKey, JSON.stringify(items))
      } catch (err) {
        console.error('Failed to save notifications to localStorage', err)
      }
    },
    [storageKey]
  )

  const addNotification = useCallback(
    (
      item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'> & {
        id?: string
        timestamp?: string
        read?: boolean
        showToastNotification?: boolean
      }
    ) => {
      const newItem: NotificationItem = {
        id: item.id || `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: item.title,
        message: item.message,
        type: item.type,
        timestamp: item.timestamp || 'Just now',
        read: item.read ?? false,
        link: item.link,
      }

      setNotifications((prev) => {
        // Prevent duplicate IDs
        const filtered = prev.filter((n) => n.id !== newItem.id)
        const updated = [newItem, ...filtered]
        saveToStorage(updated)
        return updated
      })

      if (item.showToastNotification !== false) {
        if (item.type === 'certificate' || item.type === 'success') {
          showToast.success(item.message ? `${item.title}: ${item.message}` : item.title)
        } else {
          showToast.info(item.title)
        }
      }
    },
    [saveToStorage]
  )

  const markAsRead = useCallback(
    (id: string) => {
      setNotifications((prev) => {
        const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        saveToStorage(updated)
        return updated
      })
    },
    [saveToStorage]
  )

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }))
      saveToStorage(updated)
      return updated
    })
  }, [saveToStorage])

  const removeNotification = useCallback(
    (id: string) => {
      setNotifications((prev) => {
        const updated = prev.filter((n) => n.id !== id)
        saveToStorage(updated)
        return updated
      })
    },
    [saveToStorage]
  )

  const clearAll = useCallback(() => {
    setNotifications([])
    saveToStorage([])
  }, [saveToStorage])

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <NotificationContext.Provider
      value={{
        notifications: mounted ? notifications : [],
        unreadCount: mounted ? unreadCount : 0,
        addNotification,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}
