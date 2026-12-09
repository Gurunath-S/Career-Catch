'use client'

import React, { useState, useMemo, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { showToast } from '@/lib/toast'
import {
  Bell,
  CheckCircle,
  Certificate,
  GraduationCap,
  Sparkle,
  Check,
  Trash,
  ArrowLeft,
  ArrowRight,
  MagnifyingGlass,
  Clock,
} from '@phosphor-icons/react'
import {
  useNotifications,
  NotificationItem,
  NotificationType,
} from '@/context/NotificationContext'

const TYPE_META: Record<
  NotificationType,
  { label: string; badgeClass: string; iconBg: string }
> = {
  certificate: {
    label: 'Certificate',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600 border-amber-200/70',
  },
  course: {
    label: 'Course',
    badgeClass: 'bg-blue-50 text-[#0056D2] border-blue-200',
    iconBg: 'bg-blue-50 text-[#0056D2] border-blue-200/70',
  },
  success: {
    label: 'Account Update',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
  },
  announcement: {
    label: 'Announcement',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
  },
  info: {
    label: 'Information',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    iconBg: 'bg-slate-100 text-slate-600 border-slate-200/70',
  },
}

function TypeIcon({ type, size = 20 }: { type: NotificationType; size?: number }) {
  switch (type) {
    case 'certificate':
      return <Certificate size={size} weight="duotone" />
    case 'course':
      return <GraduationCap size={size} weight="duotone" />
    case 'success':
      return <CheckCircle size={size} weight="duotone" />
    case 'announcement':
      return <Sparkle size={size} weight="duotone" />
    case 'info':
    default:
      return <Bell size={size} weight="duotone" />
  }
}

function NotificationsContent() {
  const searchParams = useSearchParams()
  const selectedIdParam = searchParams.get('id')

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAll,
  } = useNotifications()

  const [statusFilter, setStatusFilter] = useState<'all' | 'unread'>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | NotificationType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(selectedIdParam)

  useEffect(() => {
    if (selectedIdParam) {
      setSelectedId(selectedIdParam)
      markAsRead(selectedIdParam)
    }
  }, [selectedIdParam, markAsRead])

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (statusFilter === 'unread' && n.read) return false
      if (typeFilter !== 'all' && n.type !== typeFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const matchesTitle = n.title.toLowerCase().includes(q)
        const matchesMsg = n.message.toLowerCase().includes(q)
        if (!matchesTitle && !matchesMsg) return false
      }
      return true
    })
  }, [notifications, statusFilter, typeFilter, searchQuery])

  const activeNotification: NotificationItem | null = useMemo(() => {
    if (selectedId) {
      const found = filteredNotifications.find((n) => n.id === selectedId)
      if (found) return found
    }
    return filteredNotifications[0] ?? null
  }, [filteredNotifications, selectedId])

  const handleSelect = (item: NotificationItem) => {
    setSelectedId(item.id)
    if (!item.read) {
      markAsRead(item.id)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-['Inter']">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Top Breadcrumb & Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/my-learning"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0056D2] transition-colors mb-2"
            >
              <ArrowLeft size={14} weight="bold" />
              <span>Back to My Learning</span>
            </Link>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                Notifications
              </h1>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0056D2] text-xs font-bold">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              View full details of your enrollments, certificates, profile updates, and announcements.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  markAllAsRead()
                  showToast.success('All notifications marked as read.')
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-xs font-bold text-[#0056D2] transition-colors cursor-pointer shadow-2xs"
              >
                <Check size={14} weight="bold" />
                <span>Mark all read</span>
              </button>
            )}
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearAll()
                  showToast.success('All notifications cleared.')
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-rose-300 text-xs font-bold text-slate-600 hover:text-rose-600 transition-colors cursor-pointer shadow-2xs"
              >
                <Trash size={14} />
                <span>Clear all</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlass
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:bg-white transition-colors"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#0056D2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('unread')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === 'unread'
                    ? 'bg-[#0056D2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Category:
            </span>
            {(
              [
                { id: 'all', label: 'All Categories' },
                { id: 'course', label: 'Courses' },
                { id: 'certificate', label: 'Certificates' },
                { id: 'announcement', label: 'Announcements' },
                { id: 'success', label: 'Account Updates' },
                { id: 'info', label: 'General' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  typeFilter === t.id
                    ? 'bg-blue-50 text-[#0056D2] border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Master-Detail Content Area */}
        {filteredNotifications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 py-16 px-6 text-center shadow-2xs">
            <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-4 text-emerald-500">
              <CheckCircle size={36} weight="duotone" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
              No notifications found
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1">
              {notifications.length === 0
                ? "You're all caught up! New enrollments, certificate alerts, and announcements will appear here."
                : 'No notifications match your current search or filter criteria.'}
            </p>
            {(statusFilter !== 'all' || typeFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all')
                  setTypeFilter('all')
                  setSearchQuery('')
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-[#0056D2] text-white text-xs font-bold hover:bg-[#00419e] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left List */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden divide-y divide-slate-100">
              {filteredNotifications.map((item) => {
                const isSelected = activeNotification?.id === item.id
                const meta = TYPE_META[item.type] || TYPE_META.info
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`w-full text-left p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 border-l-4 border-l-[#0056D2]'
                        : item.read
                          ? 'bg-white hover:bg-slate-50'
                          : 'bg-blue-50/30 hover:bg-blue-50/60'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${meta.iconBg}`}
                    >
                      <TypeIcon type={item.type} size={18} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span
                          className={`text-xs font-bold truncate ${
                            item.read ? 'text-slate-800' : 'text-[#0056D2]'
                          }`}
                        >
                          {item.title}
                        </span>
                        {!item.read && (
                          <span className="w-2 h-2 rounded-full bg-[#0056D2] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-medium">
                        <span>{meta.label}</span>
                        <span>•</span>
                        <span>{item.timestamp}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Right Full Details Panel */}
            {activeNotification && (
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8 lg:sticky lg:top-24">
                <div className="flex items-start justify-between gap-4 pb-5 mb-5 border-b border-slate-100">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                        (TYPE_META[activeNotification.type] || TYPE_META.info).iconBg
                      }`}
                    >
                      <TypeIcon type={activeNotification.type} size={24} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            (TYPE_META[activeNotification.type] || TYPE_META.info).badgeClass
                          }`}
                        >
                          {(TYPE_META[activeNotification.type] || TYPE_META.info).label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock size={13} />
                          <span>{activeNotification.timestamp}</span>
                        </span>
                      </div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
                        {activeNotification.title}
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      removeNotification(activeNotification.id)
                      showToast.success('Notification deleted.')
                    }}
                    title="Delete notification"
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash size={18} />
                  </button>
                </div>

                <div className="space-y-6">
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeNotification.message}
                  </p>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs font-medium text-slate-400">
                      Status: {activeNotification.read ? 'Read' : 'Unread'}
                    </span>

                    {activeNotification.link && (
                      <Link
                        href={activeNotification.link}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-xs sm:text-sm font-bold transition-colors shadow-sm"
                      >
                        <span>Open Related Page</span>
                        <ArrowRight size={15} weight="bold" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default function StudentNotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <NotificationsContent />
    </Suspense>
  )
}
