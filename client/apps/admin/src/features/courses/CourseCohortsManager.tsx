import React, { useState } from 'react'
import { CourseBatch, ClassSession, CourseDeliveryMode } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import { showToast } from '../../lib/toast'
import { AdminCard } from '../../components/ui/AdminPrimitives'
import { Plus, Trash, VideoCamera, Broadcast, CalendarBlank, CheckCircle } from '@phosphor-icons/react'

interface CourseCohortsManagerProps {
  courseId: number
  deliveryMode: CourseDeliveryMode
  defaultSchedule: string
  batches: CourseBatch[]
  sessions: ClassSession[]
  onRefresh: () => Promise<void>
}

const INPUT_CLASS =
  'w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900'

export function CourseCohortsManager({
  courseId,
  deliveryMode,
  defaultSchedule,
  batches,
  sessions,
  onRefresh,
}: CourseCohortsManagerProps) {
  const [selectedBatchId, setSelectedBatchId] = useState<number | 'ALL'>('ALL')
  const [busy, setBusy] = useState(false)

  // New batch form
  const [showNewBatch, setShowNewBatch] = useState(false)
  const [batchName, setBatchName] = useState('')
  const [batchStart, setBatchStart] = useState('')
  const [batchEnd, setBatchEnd] = useState('')
  const [batchSchedule, setBatchSchedule] = useState(defaultSchedule || 'Mon, Wed, Fri · 7:30 PM IST')
  const [batchCapacity, setBatchCapacity] = useState('80')
  const [batchStatus, setBatchStatus] = useState<'UPCOMING' | 'ONGOING'>('UPCOMING')

  // New session form
  const [showNewSession, setShowNewSession] = useState(false)
  const [sessionBatchId, setSessionBatchId] = useState<string>('')
  const [sessionModule, setSessionModule] = useState('Month 1: Foundations & Architecture')
  const [sessionTitle, setSessionTitle] = useState('')
  const [sessionScheduledAt, setSessionScheduledAt] = useState('')
  const [sessionDuration, setSessionDuration] = useState('90')
  const [sessionStatus, setSessionStatus] = useState<'UPCOMING' | 'RECORDED'>(
    deliveryMode === 'RECORDED' ? 'RECORDED' : 'UPCOMING'
  )
  const [sessionRecordingUrl, setSessionRecordingUrl] = useState('')
  const [sessionStreamRef, setSessionStreamRef] = useState('')
  const [sessionPreview, setSessionPreview] = useState(false)

  const handleCreateBatch = async () => {
    if (!batchName.trim() || !batchStart || !batchEnd) {
      showToast.error('Batch name, start date, and end date are required')
      return
    }
    setBusy(true)
    try {
      await adminApi.createBatch(courseId, {
        name: batchName.trim(),
        startDate: new Date(batchStart).toISOString(),
        endDate: new Date(batchEnd).toISOString(),
        scheduleSummary: batchSchedule.trim() || defaultSchedule || 'Schedule TBA',
        capacity: batchCapacity ? parseInt(batchCapacity, 10) : null,
        status: batchStatus,
        isEnrollmentOpen: true,
      })
      showToast.success('Cohort batch created!')
      setBatchName('')
      setShowNewBatch(false)
      await onRefresh()
    } catch (err: unknown) {
      showToast.error(err instanceof Error ? err.message : 'Failed to create batch')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleBatchEnrollment = async (b: CourseBatch) => {
    setBusy(true)
    try {
      await adminApi.updateBatch(courseId, b.id, { isEnrollmentOpen: !b.isEnrollmentOpen })
      showToast.success(`Batch "${b.name}" enrollment ${!b.isEnrollmentOpen ? 'opened' : 'closed'}.`)
      await onRefresh()
    } catch (err: unknown) {
      showToast.error(err instanceof Error ? err.message : 'Failed to update batch')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteBatch = async (b: CourseBatch) => {
    if (!window.confirm(`Delete batch "${b.name}"?`)) return
    setBusy(true)
    try {
      await adminApi.deleteBatch(courseId, b.id)
      showToast.success('Batch deleted.')
      if (selectedBatchId === b.id) setSelectedBatchId('ALL')
      await onRefresh()
    } catch (err: unknown) {
      showToast.error(err instanceof Error ? err.message : 'Failed to delete batch')
    } finally {
      setBusy(false)
    }
  }

  const handleCreateSession = async () => {
    if (!sessionTitle.trim() || !sessionModule.trim()) {
      showToast.error('Module title and class title are required')
      return
    }
    setBusy(true)
    try {
      const resolvedBatchId = sessionBatchId
        ? parseInt(sessionBatchId, 10)
        : selectedBatchId !== 'ALL'
          ? selectedBatchId
          : null

      await adminApi.createSession(courseId, {
        batchId: resolvedBatchId,
        sessionNumber: sessions.length + 1,
        moduleTitle: sessionModule.trim(),
        title: sessionTitle.trim(),
        scheduledAt: sessionScheduledAt ? new Date(sessionScheduledAt).toISOString() : null,
        durationMinutes: parseInt(sessionDuration, 10) || 90,
        status: sessionStatus,
        isFreePreview: sessionPreview,
        recordingUrl: sessionRecordingUrl.trim() || null,
        streamRoomRef: sessionStreamRef.trim() || null,
      })
      showToast.success('Class session added!')
      setSessionTitle('')
      setSessionRecordingUrl('')
      setSessionStreamRef('')
      setShowNewSession(false)
      await onRefresh()
    } catch (err: unknown) {
      showToast.error(err instanceof Error ? err.message : 'Failed to add session')
    } finally {
      setBusy(false)
    }
  }

  const handleMarkRecorded = async (s: ClassSession) => {
    const urlInput = window.prompt(
      'Enter recording video URL (leave blank to use default demo recording):',
      s.recordingUrl || '/videos/lecture-1.mp4'
    )
    if (urlInput === null) return
    setBusy(true)
    try {
      await adminApi.markSessionRecorded(courseId, s.id, {
        recordingUrl: urlInput.trim() || null,
      })
      showToast.success(`"${s.title}" marked as Recorded and published to students!`)
      await onRefresh()
    } catch (err: unknown) {
      showToast.error(err instanceof Error ? err.message : 'Failed to mark session recorded')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteSession = async (s: ClassSession) => {
    if (!window.confirm(`Delete session "${s.title}"?`)) return
    setBusy(true)
    try {
      await adminApi.deleteSession(courseId, s.id)
      showToast.success('Class session deleted.')
      await onRefresh()
    } catch (err: unknown) {
      showToast.error(err instanceof Error ? err.message : 'Failed to delete session')
    } finally {
      setBusy(false)
    }
  }

  const visibleSessions = sessions.filter(
    (s) => selectedBatchId === 'ALL' || s.batchId === selectedBatchId
  )

  return (
    <div className="space-y-5">
      {deliveryMode === 'LIVE' && (
        <AdminCard
          title="Cohort Batches"
          subtitle={`${batches.length} batch${batches.length === 1 ? '' : 'es'} configured for this live program`}
          action={
            <button
              type="button"
              onClick={() => setShowNewBatch((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              <span>Add Batch</span>
            </button>
          }
        >
          {showNewBatch && (
            <div className="mb-4 p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-slate-700">Batch Name *</label>
                <input
                  type="text"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. Cohort Jan 2027"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700">Start Date *</label>
                <input
                  type="date"
                  value={batchStart}
                  onChange={(e) => setBatchStart(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700">End Date *</label>
                <input
                  type="date"
                  value={batchEnd}
                  onChange={(e) => setBatchEnd(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700">Schedule Cadence</label>
                <input
                  type="text"
                  value={batchSchedule}
                  onChange={(e) => setBatchSchedule(e.target.value)}
                  placeholder="Mon, Wed, Fri · 7:30 PM IST"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={batchCapacity}
                    onChange={(e) => setBatchCapacity(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700">Status</label>
                  <select
                    value={batchStatus}
                    onChange={(e) => setBatchStatus(e.target.value as 'UPCOMING' | 'ONGOING')}
                    className={INPUT_CLASS}
                  >
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="ONGOING">ONGOING</option>
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewBatch(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreateBatch}
                  className="px-4 py-1.5 rounded-lg bg-[#1677FF] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Save Batch
                </button>
              </div>
            </div>
          )}

          {batches.length === 0 ? (
            <p className="text-xs text-slate-500">No batches added yet. Create a cohort batch above.</p>
          ) : (
            <div className="space-y-2.5">
              {batches.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{b.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {b.status}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {b.enrolledCount ?? 0}
                        {b.capacity ? ` / ${b.capacity}` : ''} enrolled
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {new Date(b.startDate).toLocaleDateString('en-IN')} –{' '}
                      {new Date(b.endDate).toLocaleDateString('en-IN')} · {b.scheduleSummary}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleBatchEnrollment(b)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        b.isEnrollmentOpen
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {b.isEnrollmentOpen ? 'Enrollment Open' : 'Closed'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteBatch(b)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      title="Delete Batch"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      )}

      <AdminCard
        title="Live & Auto-Recorded Class Sessions"
        subtitle={`${visibleSessions.length} session${visibleSessions.length === 1 ? '' : 's'} · Past live classes become Recorded Replays`}
        action={
          <div className="flex items-center gap-2">
            {deliveryMode === 'LIVE' && batches.length > 0 && (
              <select
                value={selectedBatchId}
                onChange={(e) =>
                  setSelectedBatchId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
                }
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium"
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowNewSession((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677FF] bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              <span>Add Class Session</span>
            </button>
          </div>
        }
      >
        {showNewSession && (
          <div className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-700">Module / Month *</label>
              <input
                type="text"
                value={sessionModule}
                onChange={(e) => setSessionModule(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700">Class Title *</label>
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g. Live Class 08: Distributed Caching"
                className={INPUT_CLASS}
              />
            </div>
            {deliveryMode === 'LIVE' && batches.length > 0 && (
              <div>
                <label className="text-[11px] font-semibold text-slate-700">Target Batch</label>
                <select
                  value={sessionBatchId}
                  onChange={(e) => setSessionBatchId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">All / Course-level</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="text-[11px] font-semibold text-slate-700">Scheduled Date &amp; Time</label>
              <input
                type="datetime-local"
                value={sessionScheduledAt}
                onChange={(e) => setSessionScheduledAt(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-700">Status</label>
                <select
                  value={sessionStatus}
                  onChange={(e) => setSessionStatus(e.target.value as 'UPCOMING' | 'RECORDED')}
                  className={INPUT_CLASS}
                >
                  <option value="UPCOMING">UPCOMING (Live)</option>
                  <option value="RECORDED">RECORDED (Replay)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700">Minutes</label>
                <input
                  type="number"
                  min="5"
                  value={sessionDuration}
                  onChange={(e) => setSessionDuration(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700">Stream Room Hook Ref</label>
              <input
                type="text"
                value={sessionStreamRef}
                onChange={(e) => setSessionStreamRef(e.target.value)}
                placeholder="live-room-slot-key (optional)"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700">Recording URL (if recorded)</label>
              <input
                type="text"
                value={sessionRecordingUrl}
                onChange={(e) => setSessionRecordingUrl(e.target.value)}
                placeholder="/videos/lecture-1.mp4"
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sessionPreview}
                  onChange={(e) => setSessionPreview(e.target.checked)}
                />
                <span>Free Preview (playable before payment)</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewSession(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreateSession}
                  className="px-4 py-1.5 rounded-lg bg-[#1677FF] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Save Session
                </button>
              </div>
            </div>
          </div>
        )}

        {visibleSessions.length === 0 ? (
          <p className="text-xs text-slate-500">No class sessions scheduled yet.</p>
        ) : (
          <div className="space-y-2">
            {visibleSessions.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl border border-slate-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'RECORDED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {s.status === 'RECORDED' ? (
                        <VideoCamera size={11} weight="fill" />
                      ) : (
                        <Broadcast size={11} weight="bold" />
                      )}
                      {s.status}
                    </span>
                    <span className="text-xs font-bold text-slate-900 truncate">{s.title}</span>
                    {s.isFreePreview && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                        Preview
                      </span>
                    )}
                  </div>
                  <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-500">
                    <span>{s.moduleTitle}</span>
                    <span>•</span>
                    <span>{s.durationMinutes}m</span>
                    {s.scheduledAt && (
                      <>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarBlank size={11} />
                          {new Date(s.scheduledAt).toLocaleString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {s.status !== 'RECORDED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleMarkRecorded(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold cursor-pointer"
                    >
                      <CheckCircle size={13} weight="bold" />
                      <span>Mark Recorded</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteSession(s)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                    title="Delete Session"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  )
}
