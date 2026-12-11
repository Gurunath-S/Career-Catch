export interface CourseResumeState {
  lectureId: string
  lectureTitle?: string
  currentTime: number
  duration?: number
  completedCount?: number
  totalLectures?: number
  updatedAt: number
}

const RESUME_KEY_PREFIX = 'careercatch_resume_course_'

export function getCourseResumeState(courseId: number | string): CourseResumeState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(`${RESUME_KEY_PREFIX}${courseId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CourseResumeState>
    if (!parsed || typeof parsed.lectureId !== 'string') return null
    return {
      lectureId: parsed.lectureId,
      lectureTitle: typeof parsed.lectureTitle === 'string' ? parsed.lectureTitle : undefined,
      currentTime: typeof parsed.currentTime === 'number' && Number.isFinite(parsed.currentTime) ? parsed.currentTime : 0,
      duration: typeof parsed.duration === 'number' && Number.isFinite(parsed.duration) ? parsed.duration : undefined,
      completedCount: typeof parsed.completedCount === 'number' ? parsed.completedCount : undefined,
      totalLectures: typeof parsed.totalLectures === 'number' ? parsed.totalLectures : undefined,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    }
  } catch {
    return null
  }
}

export function saveCourseResumeState(
  courseId: number | string,
  state: CourseResumeState
): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(`${RESUME_KEY_PREFIX}${courseId}`, JSON.stringify(state))
  } catch {
    // ignore storage quota errors
  }
}

export function getCourseProgressPercent(
  courseId: number | string,
  isCompleted: boolean
): number {
  if (isCompleted) return 100
  const resume = getCourseResumeState(courseId)
  if (!resume) return 0

  if (resume.totalLectures && resume.totalLectures > 0 && resume.completedCount !== undefined) {
    const pct = Math.round((resume.completedCount / resume.totalLectures) * 100)
    if (pct > 0) return Math.min(100, pct)
  }

  if (resume.duration && resume.duration > 0 && resume.currentTime > 0) {
    const pct = Math.round((resume.currentTime / resume.duration) * 100)
    return Math.min(99, Math.max(1, pct))
  }

  return 0
}

export function formatResumeTime(secs: number): string {
  const safe = Math.max(0, Math.floor(secs))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
