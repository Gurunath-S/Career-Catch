'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import {
  Bell,
  CheckCircle,
  Certificate,
  GraduationCap,
  Sparkle,
  X,
  Check,
  Trash,
} from '@phosphor-icons/react'
import { useNotifications, NotificationItem, NotificationType } from '@/context/NotificationContext'

export default function NotificationBell({ className = '' }: { className?: string }) {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAll,
  } = useNotifications()

  const [isOpen, setIsOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all')
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [isOpen])

  const filteredNotifications =
    activeFilter === 'unread' ? notifications.filter((n) => !n.read) : notifications

  const renderIcon = (type: NotificationType) => {
    switch (type) {
      case 'certificate':
        return (
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
            <Certificate size={18} weight="duotone" />
          </div>
        )
      case 'course':
        return (
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0056D2] flex items-center justify-center shrink-0 border border-blue-200/60">
            <GraduationCap size={18} weight="duotone" />
          </div>
        )
      case 'success':
        return (
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200/60">
            <CheckCircle size={18} weight="duotone" />
          </div>
        )
      case 'announcement':
        return (
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-200/60">
            <Sparkle size={18} weight="duotone" />
          </div>
        )
      case 'info':
      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 border border-slate-200/60">
            <Bell size={18} weight="duotone" />
          </div>
        )
    }
  }

  return (
    <div ref={dropdownRef} className={`relative inline-block ${className}`}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="View notifications"
        aria-expanded={isOpen}
        className={`relative p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
          isOpen
            ? 'bg-blue-50 text-[#0056D2] border-blue-200 shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-transparent hover:border-slate-200'
        }`}
      >
        <Bell size={20} weight={unreadCount > 0 ? 'fill' : 'bold'} className={unreadCount > 0 ? 'text-[#0056D2]' : ''} />

        {/* Unread Counter Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-white shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-[calc(100%+8px)] w-[320px] sm:w-[380px] bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 text-left overflow-hidden font-['Inter']"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-['Plus_Jakarta_Sans'] font-bold text-slate-900 text-sm">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#0056D2] text-[11px] font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0056D2] hover:underline cursor-pointer"
                >
                  <Check size={12} weight="bold" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 px-3 pt-2.5 pb-1 border-b border-slate-100 bg-white text-xs">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  activeFilter === 'all'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('unread')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  activeFilter === 'unread'
                    ? 'bg-slate-100 text-[#0056D2]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Notifications List */}
            <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
              {filteredNotifications.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-200">
                    <CheckCircle size={28} weight="duotone" className="text-emerald-500" />
                  </div>
                  <p className="text-xs font-bold text-slate-700">All caught up!</p>
                  <p className="text-[11px] text-slate-400 max-w-[220px] mx-auto">
                    {activeFilter === 'unread'
                      ? 'No unread notifications at the moment.'
                      : 'You do not have any notifications right now.'}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((n: NotificationItem) => (
                  <div
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={`p-3.5 flex items-start gap-3 transition-colors group relative cursor-pointer ${
                      n.read ? 'bg-white hover:bg-slate-50/70' : 'bg-blue-50/40 hover:bg-blue-50/70'
                    }`}
                  >
                    {/* Icon */}
                    {renderIcon(n.type)}

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-6">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <h4
                          className={`text-xs font-bold truncate ${
                            n.read ? 'text-slate-800' : 'text-[#0056D2]'
                          }`}
                        >
                          {n.title}
                        </h4>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-[#0056D2] shrink-0" />
                        )}
                      </div>

                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {n.message}
                      </p>

                      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                        <span>{n.timestamp}</span>
                        {n.link && (
                          <>
                            <span>•</span>
                            <Link
                              href={n.link}
                              onClick={() => {
                                markAsRead(n.id)
                                setIsOpen(false)
                              }}
                              className="font-bold text-[#0056D2] hover:underline"
                            >
                              View details →
                            </Link>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Delete / Dismiss */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeNotification(n.id)
                      }}
                      title="Dismiss notification"
                      className="opacity-0 group-hover:opacity-100 absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-all cursor-pointer"
                    >
                      <X size={12} weight="bold" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div className="p-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs px-4">
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  <Trash size={12} />
                  <span>Clear all</span>
                </button>

                <Link
                  href="/my-learning"
                  onClick={() => setIsOpen(false)}
                  className="text-[11px] font-bold text-[#0056D2] hover:underline"
                >
                  Go to My Learning →
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
