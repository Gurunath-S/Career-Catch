import type { ReactNode } from 'react'
import { ArrowLeft, CheckCircle, WarningCircle, X } from '@phosphor-icons/react'

interface AdminCardProps {
  title?: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}

/**
 * Primary white card surface matching the clean SaaS admin visual language.
 */
export function AdminCard({
  title,
  subtitle,
  action,
  children,
  className = '',
  bodyClassName = 'p-5 sm:p-6',
}: AdminCardProps) {
  return (
    <section
      className={`bg-white rounded-2xl border border-slate-200/75 shadow-[0_1px_3px_rgba(15,23,42,0.03)] ${className}`}
    >
      {(title || action) && (
        <div className="px-5 sm:px-6 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-bold text-slate-900 leading-snug tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={title || action ? `px-5 sm:px-6 pb-5 sm:pb-6 ${bodyClassName === 'p-0' ? '!p-0' : ''}` : bodyClassName}>
        {children}
      </div>
    </section>
  )
}

interface AdminSubCardProps {
  title?: string
  children: ReactNode
  className?: string
}

/**
 * Tinted inner card container used for nested summaries, notes, and snapshot blocks.
 */
export function AdminSubCard({ title, children, className = '' }: AdminSubCardProps) {
  return (
    <div
      className={`rounded-xl bg-slate-50/85 border border-slate-200/60 p-4 ${className}`}
    >
      {title && (
        <h3 className="text-[13px] font-bold text-slate-800 mb-3">{title}</h3>
      )}
      {children}
    </div>
  )
}

interface KeyValueRowProps {
  label: string
  value: ReactNode
  className?: string
}

/**
 * Clean key-value row with muted label on the left and dark value on the right.
 */
export function KeyValueRow({ label, value, className = '' }: KeyValueRowProps) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 text-[13px] ${className}`}>
      <span className="text-slate-400 font-normal shrink-0">{label}:</span>
      <span className="text-slate-800 font-semibold text-right break-words min-w-0">
        {value}
      </span>
    </div>
  )
}

const STATUS_STYLE_MAP: Record<string, { bg: string; label?: string }> = {
  CONFIRMED: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', label: 'Confirmed' },
  COMPLETED: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', label: 'Completed' },
  ACTIVE: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', label: 'Active' },
  LIVE: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', label: 'Live' },
  PUBLISHED: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', label: 'Published' },
  ENROLLED: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', label: 'Enrolled' },

  SCHEDULED: { bg: 'bg-blue-50 text-[#1677FF] border-blue-200/70', label: 'Scheduled' },
  CONTACTED: { bg: 'bg-blue-50 text-[#1677FF] border-blue-200/70', label: 'Contacted' },
  INTERESTED: { bg: 'bg-blue-50 text-[#1677FF] border-blue-200/70', label: 'Interested' },

  PENDING: { bg: 'bg-amber-50 text-amber-600 border-amber-200/70', label: 'Pending' },
  NEW: { bg: 'bg-amber-50 text-amber-600 border-amber-200/70', label: 'New' },
  DRAFT: { bg: 'bg-amber-50 text-amber-600 border-amber-200/70', label: 'Draft' },
  FOLLOW_UP: { bg: 'bg-amber-50 text-amber-600 border-amber-200/70', label: 'Follow Up' },

  CANCELLED: { bg: 'bg-rose-50 text-rose-600 border-rose-200/70', label: 'Cancelled' },
  NOT_INTERESTED: { bg: 'bg-rose-50 text-rose-600 border-rose-200/70', label: 'Not Interested' },
  REFUNDED: { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Refunded' },
  ARCHIVED: { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Archived' },
  INACTIVE: { bg: 'bg-slate-100 text-slate-500 border-slate-200', label: 'No Active Course' },
}

interface StatusBadgeProps {
  status: string
  customLabel?: string
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, customLabel, size = 'sm' }: StatusBadgeProps) {
  const key = status.toUpperCase()
  const config = STATUS_STYLE_MAP[key] || {
    bg: 'bg-slate-100 text-slate-600 border-slate-200',
  }
  const text = customLabel || config.label || status

  return (
    <span
      className={`inline-flex items-center font-semibold border rounded-lg whitespace-nowrap ${config.bg} ${
        size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]'
      }`}
    >
      {text}
    </span>
  )
}

interface DetailActionBarProps {
  status: string
  statusLabel?: string
  actions?: ReactNode
}

/**
 * Sub-header bar for detail pages ("Status: [Confirmed]" on left, action pills on right).
 */
export function DetailActionBar({ status, statusLabel, actions }: DetailActionBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span className="text-[13px] text-slate-500 font-medium">Status:</span>
        <StatusBadge status={status} customLabel={statusLabel} size="md" />
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

interface DetailFooterBarProps {
  metaText: string
  backLabel: string
  onBack: () => void
}

/**
 * Footer bar for detail pages ("Last updated: ..." on left, blue "Back to ..." CTA on right).
 */
export function DetailFooterBar({ metaText, backLabel, onBack }: DetailFooterBarProps) {
  return (
    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <span className="text-xs text-slate-400 font-medium">{metaText}</span>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold shadow-sm shadow-[#1677FF]/25 transition-all cursor-pointer self-start sm:self-auto"
      >
        <ArrowLeft size={14} weight="bold" />
        <span>{backLabel}</span>
      </button>
    </div>
  )
}

interface AlertBannerProps {
  type: 'error' | 'success'
  message: string
  onDismiss: () => void
}

export function AlertBanner({ type, message, onDismiss }: AlertBannerProps) {
  const isError = type === 'error'
  return (
    <div
      className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
        isError
          ? 'bg-rose-50/90 border-rose-200 text-rose-700'
          : 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isError ? (
          <WarningCircle size={18} weight="bold" className="shrink-0 text-rose-600" />
        ) : (
          <CheckCircle size={18} weight="bold" className="shrink-0 text-emerald-600" />
        )}
        <span className="truncate sm:whitespace-normal">{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className={`p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
          isError ? 'text-rose-500 hover:bg-rose-100' : 'text-emerald-600 hover:bg-emerald-100'
        }`}
        aria-label="Dismiss alert"
      >
        <X size={14} weight="bold" />
      </button>
    </div>
  )
}
