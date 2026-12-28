'use client'

import { useState, useEffect, useRef, useMemo, type FormEvent, type ChangeEvent, type MouseEvent as ReactMouseEvent } from 'react'
import Link from 'next/link'
import {
  Play,
  Pause,
  CheckCircle,
  Circle,
  CaretDown,
  CaretUp,
  ShareNetwork,
  DownloadSimple,
  Star,
  MagnifyingGlass,
  Paperclip,
  Check,
  X,
  SpeakerHigh,
  SpeakerSlash,
  CornersOut,
  CornersIn,
  CalendarBlank,
  ThumbsUp,
  GraduationCap,
  Broadcast,
  VideoCamera,
} from '@phosphor-icons/react'
import { Course, CourseBatch, ClassSession, ClassSessionStatus } from '@careercatch/shared-types'
import { showToast } from '@/lib/toast'
import {
  getCourseResumeState,
  saveCourseResumeState,
} from '@/lib/learningProgress'
import {
  isAwsS3Course,
  getLectureVideoUrl,
  getCoursePreviewVideo,
  resolveVideoUrl,
  AWS_COURSE_SYLLABUS,
} from '@/lib/video'

interface LectureItem {
  id: string
  sessionId?: number
  title: string
  duration: string
  preview?: boolean
  description?: string
  videoUrl?: string
  sessionStatus?: ClassSessionStatus
  scheduledAt?: string | Date | null
  streamRoomRef?: string | null
  notesUrl?: string | null
}

function SkipSecondsIcon({
  direction,
  seconds = 10,
}: {
  direction: 'backward' | 'forward'
  seconds?: number
}) {
  const isBack = direction === 'backward'
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d={
          isBack
            ? 'M12 5a8 8 0 1 1-7.45 5.1'
            : 'M12 5a8 8 0 1 0 7.45 5.1'
        }
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d={
          isBack
            ? 'M12 2.2L8.1 5.1L12 8V2.2Z'
            : 'M12 2.2L15.9 5.1L12 8V2.2Z'
        }
        fill="currentColor"
      />
      <text
        x="12"
        y="16.2"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="800"
        fill="currentColor"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {seconds}
      </text>
    </svg>
  )
}

interface SyllabusSection {
  module: string
  weeks?: string
  duration?: string
  lecturesCount?: number
  exercise?: string
  lectures?: LectureItem[]
}

const LOCAL_VIDEOS = [
  '/videos/lecture-1.mp4',
  '/videos/lecture-2.mp4',
  '/videos/lecture-3.mp4',
]

const DEFAULT_SYLLABUS: SyllabusSection[] = [
  {
    module: 'Section 1: Course Orientation & Prerequisites',
    duration: '14m',
    lectures: [
      {
        id: 's1-l1',
        title: '1. Welcome to the Course & Architecture Roadmap',
        duration: '04:43',
        description: 'Understand the end-to-end learning roadmap, tools used, and course milestones.',
        videoUrl: LOCAL_VIDEOS[0],
      },
      {
        id: 's1-l2',
        title: '2. Development Environment Setup (VS Code, Node & Git)',
        duration: '04:07',
        description: 'Set up your local machine with professional linters, extensions, and CLI tools.',
        videoUrl: LOCAL_VIDEOS[1],
      },
      {
        id: 's1-l3',
        title: '3. Understanding Modern Project Architecture',
        duration: '04:55',
        description: 'Core concepts, modular abstractions, design systems, and best practices.',
        videoUrl: LOCAL_VIDEOS[2],
      },
    ],
  },
  {
    module: 'Section 2: Deep Dive Core Concepts & Design Systems',
    duration: '14m',
    lectures: [
      {
        id: 's2-l1',
        title: '4. Component Architecture & State Management',
        duration: '04:43',
        description: 'Building predictable state machines, hooks, and reactive UI elements.',
        videoUrl: LOCAL_VIDEOS[0],
      },
      {
        id: 's2-l2',
        title: '5. Styling, Responsive Layouts & Tokens',
        duration: '04:07',
        description: 'Implementing token-driven utility styling with responsive breakpoints.',
        videoUrl: LOCAL_VIDEOS[1],
      },
      {
        id: 's2-l3',
        title: '6. API Integrations & Data Fetching Patterns',
        duration: '04:55',
        description: 'Handling asynchronous workflows, cache invalidation, and error boundaries.',
        videoUrl: LOCAL_VIDEOS[2],
      },
    ],
  },
  {
    module: 'Section 3: Production Testing, Optimization & CI/CD',
    duration: '14m',
    lectures: [
      {
        id: 's3-l1',
        title: '7. Automated Testing & Verification Gates',
        duration: '04:43',
        description: 'Writing unit and integration tests with reliable regression proofs.',
        videoUrl: LOCAL_VIDEOS[0],
      },
      {
        id: 's3-l2',
        title: '8. Performance Profiling & Lighthouse Audits',
        duration: '04:07',
        description: 'Measuring Core Web Vitals, tree shaking, and code splitting.',
        videoUrl: LOCAL_VIDEOS[1],
      },
      {
        id: 's3-l3',
        title: '9. Deployment to Production & CDN Distribution',
        duration: '04:55',
        description: 'Configuring continuous deployment, SSL certificates, and edge caching.',
        videoUrl: LOCAL_VIDEOS[2],
      },
    ],
  },
  {
    module: 'Section 4: Real-World Capstone Project Deliverable',
    duration: '14m',
    lectures: [
      {
        id: 's4-l1',
        title: '10. Project Specification & Architecture Breakdown',
        duration: '04:43',
        description: 'Designing the database schema, API contracts, and user journey wireframes.',
        videoUrl: LOCAL_VIDEOS[0],
      },
      {
        id: 's4-l2',
        title: '11. Building the End-to-End Application',
        duration: '04:07',
        description: 'Implementing the core business logic, security middleware, and auth flows.',
        videoUrl: LOCAL_VIDEOS[1],
      },
      {
        id: 's4-l3',
        title: '12. Final Code Review & Portfolio Submission',
        duration: '04:55',
        description: 'Preparing your GitHub repo for mentor review and verified certification.',
        videoUrl: LOCAL_VIDEOS[2],
      },
    ],
  },
]

interface CourseLearnPlayerProps {
  course: Course
  sessions?: ClassSession[]
  batch?: CourseBatch | null
  initialSessionId?: number | null
}

export default function CourseLearnPlayer({
  course,
  sessions = [],
  batch = null,
  initialSessionId = null,
}: CourseLearnPlayerProps) {
  const [sidebarFilter, setSidebarFilter] = useState<'all' | 'recorded' | 'upcoming'>('all')

  // Normalize curriculum: prefer relational ClassSession records when present, fallback to syllabus JSON
  const sections: SyllabusSection[] = useMemo(() => {
    const activeSessions = sessions.length > 0 ? sessions : course.sessions || []
    if (activeSessions.length > 0) {
      const grouped = new Map<string, ClassSession[]>()
      for (const s of activeSessions) {
        const mod = s.moduleTitle || 'Module 1: Core Curriculum'
        const list = grouped.get(mod) || []
        list.push(s)
        grouped.set(mod, list)
      }
      return Array.from(grouped.entries()).map(([moduleName, items]) => {
        const totalMins = items.reduce((sum, item) => sum + (item.durationMinutes || 90), 0)
        const hrs = Math.floor(totalMins / 60)
        const mins = totalMins % 60
        return {
          module: moduleName,
          duration: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
          lectures: items.map((s) => ({
            id: `session-${s.id}`,
            sessionId: s.id,
            title: s.title,
            duration: `${s.durationMinutes || 90}m`,
            description:
              s.description ||
              (s.status === 'RECORDED'
                ? 'Automatically recorded replay from the live cohort session.'
                : 'Upcoming scheduled live class. Recording will appear automatically once finished.'),
            videoUrl: s.recordingUrl || undefined,
            sessionStatus: s.status,
            scheduledAt: s.scheduledAt,
            streamRoomRef: s.streamRoomRef,
            notesUrl: s.notesUrl,
          })),
        }
      })
    }

    const isAws = isAwsS3Course(course)
    if (course.syllabus && Array.isArray(course.syllabus) && course.syllabus.length > 0) {
      return (course.syllabus as unknown as Array<{
        module?: string
        title?: string
        duration?: string
        lectures?: Array<{ id?: string; title?: string; duration?: string; description?: string; videoUrl?: string }>
        lessons?: Array<{ id?: string; title?: string; duration?: string; description?: string; videoUrl?: string }>
        topics?: string[]
      }>).map((sec, sidx) => {
        const rawItems = sec.lectures || sec.lessons
        return {
          module: sec.module || sec.title || `Section ${sidx + 1}: Core Deliverables`,
          duration: sec.duration || '45m',
          lectures: rawItems
            ? rawItems.map((l, lidx) => ({
                id: l.id || `s${sidx + 1}-l${lidx + 1}`,
                title: l.title || `${lidx + 1}. Lecture Overview`,
                duration: l.duration || '12:00',
                description: l.description || 'Hands-on practice and implementation details.',
                videoUrl: getLectureVideoUrl(course, l.videoUrl, lidx),
              }))
            : (sec.topics || []).map((t, tidx) => ({
                id: `s${sidx + 1}-l${tidx + 1}`,
                title: `${tidx + 1}. ${t}`,
                duration: `${10 + tidx * 2}:30`,
                description: `Deep dive into ${t} with code walkthroughs.`,
                videoUrl: getLectureVideoUrl(course, null, tidx),
              })),
        }
      })
    }
    return isAws ? AWS_COURSE_SYLLABUS : DEFAULT_SYLLABUS
  }, [course, sessions])

  // Flatten all lectures
  const allLectures = useMemo(() => {
    return sections.flatMap((sec) => sec.lectures || [])
  }, [sections])

  const recordedCount = useMemo(
    () => allLectures.filter((l) => !l.sessionStatus || l.sessionStatus === 'RECORDED').length,
    [allLectures]
  )
  const upcomingCount = useMemo(
    () =>
      allLectures.filter((l) => l.sessionStatus === 'UPCOMING' || l.sessionStatus === 'LIVE_NOW').length,
    [allLectures]
  )

  // Active Lecture State
  const [currentLecture, setCurrentLecture] = useState<LectureItem>(() => {
    if (initialSessionId) {
      const requested = allLectures.find((l) => l.sessionId === initialSessionId)
      if (requested) return requested
    }
    return allLectures[0] || (isAwsS3Course(course) ? AWS_COURSE_SYLLABUS[0].lectures![0] : DEFAULT_SYLLABUS[0].lectures![0])
  })
  const [videoSrc, setVideoSrc] = useState<string>(() => {
    return resolveVideoUrl(
      allLectures[0]?.videoUrl ||
      (isAwsS3Course(course) ? AWS_COURSE_SYLLABUS[0].lectures![0].videoUrl : DEFAULT_SYLLABUS[0].lectures![0].videoUrl) ||
      ''
    )
  })

  useEffect(() => {
    setVideoSrc(resolveVideoUrl(currentLecture?.videoUrl) || getCoursePreviewVideo(course))
    if (videoRef.current && Number.isFinite(videoRef.current.duration) && videoRef.current.duration > 0) {
      setDuration(videoRef.current.duration)
    }
  }, [currentLecture, course])

  // Completed Lectures Set (persisted in localStorage)
  const storageKey = `careercatch_progress_course_${course.id}`
  const [completedLectures, setCompletedLectures] = useState<Set<string>>(new Set())

  const pendingResumeTimeRef = useRef<number>(0)
  const hasRestoredResumeRef = useRef<boolean>(false)
  const lastSavedAtRef = useRef<number>(0)
  const latestPlaybackRef = useRef<{
    lecture: LectureItem
    completedCount: number
  }>({
    lecture: currentLecture,
    completedCount: 0,
  })

  useEffect(() => {
    latestPlaybackRef.current = {
      lecture: currentLecture,
      completedCount: completedLectures.size,
    }
  }, [currentLecture, completedLectures.size])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setCompletedLectures(new Set(parsed))
        }
      }
    } catch {
      // ignore
    }
  }, [storageKey])

  // Restore last watched lecture & timestamp from localStorage (skip if initialSessionId was requested)
  useEffect(() => {
    if (hasRestoredResumeRef.current || allLectures.length === 0) return
    hasRestoredResumeRef.current = true

    if (initialSessionId) {
      const requested = allLectures.find((l) => l.sessionId === initialSessionId)
      if (requested) {
        const targetSectionIdx = sections.findIndex((sec) =>
          (sec.lectures || []).some((l) => l.id === requested.id)
        )
        if (targetSectionIdx >= 0) {
          setOpenSections((prev) => new Set(prev).add(targetSectionIdx))
        }
        setCurrentLecture(requested)
        return
      }
    }

    const saved = getCourseResumeState(course.id)
    if (!saved) return

    const matchedIndex = allLectures.findIndex((l) => l.id === saved.lectureId)
    if (matchedIndex < 0) return

    const matchedLecture = allLectures[matchedIndex]
    const targetSectionIdx = sections.findIndex((sec) =>
      (sec.lectures || []).some((l) => l.id === matchedLecture.id)
    )
    if (targetSectionIdx >= 0) {
      setOpenSections((prev) => new Set(prev).add(targetSectionIdx))
    }

    setCurrentLecture(matchedLecture)
    if (saved.currentTime > 1) {
      pendingResumeTimeRef.current = saved.currentTime
      const el = videoRef.current
      if (el && el.readyState >= 1 && Number.isFinite(el.duration) && el.duration > 0) {
        if (saved.currentTime < el.duration - 2) {
          el.currentTime = saved.currentTime
          setCurrentTime(saved.currentTime)
        }
        pendingResumeTimeRef.current = 0
      }
    }
  }, [course.id, allLectures, sections, initialSessionId])

  // Persist playback position before leaving/unmounting
  useEffect(() => {
    const flushResume = () => {
      const el = videoRef.current
      const { lecture, completedCount: count } = latestPlaybackRef.current
      saveCourseResumeState(course.id, {
        lectureId: lecture.id,
        lectureTitle: lecture.title,
        currentTime: el ? el.currentTime : 0,
        duration: el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : undefined,
        completedCount: count,
        totalLectures: allLectures.length,
        updatedAt: Date.now(),
      })
    }

    window.addEventListener('beforeunload', flushResume)
    return () => {
      window.removeEventListener('beforeunload', flushResume)
      flushResume()
    }
  }, [course.id, allLectures.length])

  const toggleCompleteLecture = (lectureId: string, e?: ReactMouseEvent) => {
    if (e) e.stopPropagation()
    const isAlreadyCompleted = completedLectures.has(lectureId)
    const updated = new Set(completedLectures)
    if (isAlreadyCompleted) {
      updated.delete(lectureId)
    } else {
      updated.add(lectureId)
      showToast.success('Lecture marked as completed!')
    }
    setCompletedLectures(updated)
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(updated)))
    } catch {
      // ignore
    }
    const el = videoRef.current
    saveCourseResumeState(course.id, {
      lectureId: currentLecture.id,
      lectureTitle: currentLecture.title,
      currentTime: el ? el.currentTime : currentTime,
      duration: el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration || undefined,
      completedCount: updated.size,
      totalLectures: allLectures.length,
      updatedAt: Date.now(),
    })
  }

  // Open Section Accordions
  const [openSections, setOpenSections] = useState<Set<number>>(new Set([0]))
  const toggleSection = (sidx: number) => {
    setOpenSections((prev) => {
      const updated = new Set(prev)
      if (updated.has(sidx)) updated.delete(sidx)
      else updated.add(sidx)
      return updated
    })
  }

  // Video Player Controls & State
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerContainerRef = useRef<HTMLDivElement>(null)
  const speedMenuRef = useRef<HTMLDivElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    if (!speedMenuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (speedMenuRef.current && !speedMenuRef.current.contains(event.target as Node)) {
        setSpeedMenuOpen(false)
      }
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSpeedMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [speedMenuOpen])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showProgressDropdown, setShowProgressDropdown] = useState(false)
  const [showScheduleBanner, setShowScheduleBanner] = useState(true)

  // Tabs state: Overview, Q&A, Notes, Announcements, Reviews, Learning Tools
  const [activeTab, setActiveTab] = useState<
    'overview' | 'qa' | 'notes' | 'announcements' | 'reviews' | 'tools'
  >('overview')

  // Search input inside course
  const [searchContentQuery, setSearchContentQuery] = useState('')

  // Q&A questions state
  const [qaList, setQaList] = useState([
    {
      id: 'qa-1',
      author: 'Rohit K.',
      title: 'How should I structure the environment variables in Next.js 15?',
      body: 'In module 2 we created .env.local, but should we keep separate files for staging vs production deployments?',
      replies: 2,
      votes: 5,
      timestamp: '2 days ago',
      answered: true,
      answer: 'Great question Rohit! Next.js automatically respects .env.production and .env.local. In Vercel or Docker, inject variables directly into the deployment environment rather than checking them into git.',
    },
    {
      id: 'qa-2',
      author: 'Priya N.',
      title: 'Can we use PostgreSQL connection pooling on serverless routes?',
      body: 'I ran into connection exhaustion when running multiple concurrent API requests.',
      replies: 1,
      votes: 8,
      timestamp: '5 days ago',
      answered: true,
      answer: 'Yes, absolutely. For serverless functions, use Prisma Accelerate, PgBouncer, or Supabase Pooler (port 6543) with a connection limit of 1-2 per lambda.',
    },
  ])
  const [newQuestionTitle, setNewQuestionTitle] = useState('')
  const [newQuestionBody, setNewQuestionBody] = useState('')
  const [isAskingQa, setIsAskingQa] = useState(false)

  // Notes state
  const [notesList, setNotesList] = useState([
    {
      id: 'note-1',
      time: 45,
      timeFormatted: '00:45',
      text: 'Remember to verify the PostgreSQL connection string before migrating schemas.',
    },
  ])
  const [newNoteText, setNewNoteText] = useState('')

  // Progress Calculations
  const totalLecturesCount = allLectures.length || 1
  const completedCount = completedLectures.size
  const progressPercent = Math.min(100, Math.round((completedCount / totalLecturesCount) * 100))

  // Video Event Handlers
  const togglePlay = () => {
    if (!videoRef.current) return
    if (isPlaying) {
      videoRef.current.pause()
    } else {
      videoRef.current.play().catch((err) => {
        console.warn('Video play error:', err)
        setIsPlaying(false)
      })
    }
  }

  const persistPlayback = (lecture: LectureItem, time: number, dur?: number) => {
    saveCourseResumeState(course.id, {
      lectureId: lecture.id,
      lectureTitle: lecture.title,
      currentTime: time,
      duration: dur && Number.isFinite(dur) && dur > 0 ? dur : undefined,
      completedCount: completedLectures.size,
      totalLectures: allLectures.length,
      updatedAt: Date.now(),
    })
  }

  const handleTimeUpdate = () => {
    if (!videoRef.current) return
    const nowTime = videoRef.current.currentTime
    setCurrentTime(nowTime)
    const now = Date.now()
    if (now - lastSavedAtRef.current >= 1500) {
      lastSavedAtRef.current = now
      persistPlayback(currentLecture, nowTime, videoRef.current.duration)
    }
  }

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return
    const vidDuration = videoRef.current.duration
    if (Number.isFinite(vidDuration) && vidDuration > 0) {
      setDuration(vidDuration)
      if (pendingResumeTimeRef.current > 0) {
        if (pendingResumeTimeRef.current < vidDuration - 2) {
          videoRef.current.currentTime = pendingResumeTimeRef.current
          setCurrentTime(pendingResumeTimeRef.current)
        }
        pendingResumeTimeRef.current = 0
      }
    }
  }

  const handleSeek = (e: ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value)
    setCurrentTime(time)
    if (videoRef.current) {
      videoRef.current.currentTime = time
      persistPlayback(currentLecture, time, videoRef.current.duration)
    }
  }

  const skipTime = (seconds: number) => {
    if (!videoRef.current) return
    videoRef.current.currentTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + seconds))
  }

  const toggleMute = () => {
    if (!videoRef.current) return
    videoRef.current.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleVolumeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value)
    setVolume(val)
    if (videoRef.current) {
      videoRef.current.volume = val
      videoRef.current.muted = val === 0
      setIsMuted(val === 0)
    }
  }

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate)
    if (videoRef.current) {
      videoRef.current.playbackRate = rate
    }
  }

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  // Handle Video Finish
  const handleVideoEnded = () => {
    setIsPlaying(false)
    toggleCompleteLecture(currentLecture.id)

    // Automatically navigate to next lecture if exists
    const currentIndex = allLectures.findIndex((l) => l.id === currentLecture.id)
    if (currentIndex >= 0 && currentIndex < allLectures.length - 1) {
      const nextLecture = allLectures[currentIndex + 1]
      setCurrentLecture(nextLecture)
      if (videoRef.current) {
        videoRef.current.currentTime = 0
      }
      persistPlayback(nextLecture, 0, videoRef.current?.duration)
      showToast.success(`Now playing: ${nextLecture.title}`)
    }
  }

  // Select Lecture
  const handleSelectLecture = (lecture: LectureItem, sidx: number) => {
    pendingResumeTimeRef.current = 0
    setCurrentLecture(lecture)
    setCurrentTime(0)
    if (!openSections.has(sidx)) {
      setOpenSections((prev) => new Set(prev).add(sidx))
    }
    if (videoRef.current) {
      videoRef.current.currentTime = 0
      videoRef.current.play().catch(() => {})
    }
    persistPlayback(lecture, 0, videoRef.current?.duration)
  }

  // Add Q&A Question
  const handleAddQuestion = (e: FormEvent) => {
    e.preventDefault()
    if (!newQuestionTitle.trim()) return
    const newQ = {
      id: `qa-${Date.now()}`,
      author: 'You',
      title: newQuestionTitle.trim(),
      body: newQuestionBody.trim() || 'No additional details provided.',
      replies: 0,
      votes: 1,
      timestamp: 'Just now',
      answered: false,
      answer: '',
    }
    setQaList([newQ, ...qaList])
    setNewQuestionTitle('')
    setNewQuestionBody('')
    setIsAskingQa(false)
    showToast.success('Question posted to mentor community!')
  }

  // Add Note
  const handleAddNote = (e: FormEvent) => {
    e.preventDefault()
    if (!newNoteText.trim()) return
    const newN = {
      id: `note-${Date.now()}`,
      time: Math.floor(currentTime),
      timeFormatted: formatTime(currentTime),
      text: newNoteText.trim(),
    }
    setNotesList([newN, ...notesList])
    setNewNoteText('')
    showToast.success(`Note saved at ${newN.timeFormatted}`)
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-['Inter'] flex flex-col">
      {/* ══════════════════════════════════════════════════════════════════════
          1. UDEMY-STYLE TOP HEADER (DARK BANNER)
         ══════════════════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-[#1c1d1f] text-white h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between border-b border-white/10 select-none">
        {/* Left: Brand & Course Title */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            href="/my-learning"
            className="flex items-center gap-2 text-white hover:text-blue-400 transition-colors shrink-0"
            title="Back to My Learning"
          >
            <div className="w-8 h-8 rounded-lg bg-[#0056D2] flex items-center justify-center font-bold text-white shadow-xs">
              <GraduationCap size={20} weight="bold" />
            </div>
            <span className="hidden md:inline font-['Plus_Jakarta_Sans'] font-extrabold text-sm tracking-tight text-white">
              CareerCatch
            </span>
          </Link>

          <span className="text-slate-600 text-lg hidden sm:inline">|</span>

          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-xs sm:text-sm font-semibold text-slate-200 truncate max-w-60 sm:max-w-md lg:max-w-lg">
              {course.title}
            </h1>
            {batch?.name && (
              <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-blue-200 border border-white/15 shrink-0">
                {batch.name}
              </span>
            )}
          </div>
        </div>

        {/* Right: Progress Dropdown, Share, & Sidebar Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Your Progress Gauge Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowProgressDropdown(!showProgressDropdown)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 border border-white/10 transition-colors cursor-pointer"
            >
              <div className="w-4 h-4 rounded-full border-2 border-emerald-400 flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <span className="hidden sm:inline">Your progress</span>
              <span className="font-bold text-emerald-400">{progressPercent}%</span>
              <CaretDown size={12} weight="bold" />
            </button>

            {/* Progress Dropdown */}
            {showProgressDropdown && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-72 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 text-slate-800 z-50 text-xs animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-900">Course Progress</span>
                  <span className="font-extrabold text-[#0056D2]">{progressPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-3">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed mb-3">
                  {completedCount} of {totalLecturesCount} complete. Complete all lectures to unlock your verified course certificate.
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-500">Certificate</span>
                  <span className={`font-bold ${progressPercent === 100 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {progressPercent === 100 ? 'Ready to Claim 🎉' : 'Locked (100% required)'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Share Button */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                navigator.clipboard.writeText(window.location.href)
                showToast.success('Course player link copied to clipboard!')
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 border border-white/10 transition-colors cursor-pointer"
            title="Share course"
          >
            <ShareNetwork size={14} weight="bold" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Toggle Sidebar Button */}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              sidebarOpen
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-white/10 text-slate-200 hover:bg-white/15 border-white/10'
            }`}
            title={sidebarOpen ? 'Hide Course Content' : 'Show Course Content'}
          >
            <Paperclip size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════════════════════
          2. MAIN 2-COLUMN UDEMY WORKSPACE (VIDEO ON LEFT, SYLLABUS ON RIGHT)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col lg:flex-row w-full max-w-[1920px] mx-auto min-h-0">
        {/* ─── LEFT COLUMN: VIDEO PLAYER + TABS WORKSPACE ──────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col bg-[#F8FAFC]">
          {/* VIDEO PLAYER OR LIVE CLASSROOM PLACEHOLDER */}
          {currentLecture.sessionStatus === 'UPCOMING' || currentLecture.sessionStatus === 'LIVE_NOW' ? (
            <div className="relative w-full bg-linear-to-br from-[#0F172A] via-[#101B3C] to-[#1E293B] aspect-video max-h-[72vh] flex items-center justify-center p-6 sm:p-10 text-white">
              <div className="max-w-xl w-full rounded-2xl border border-white/15 bg-white/5 backdrop-blur-md p-6 sm:p-8 text-center space-y-4 shadow-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold uppercase tracking-wider">
                  <Broadcast size={15} weight="bold" />
                  <span>
                    {currentLecture.sessionStatus === 'LIVE_NOW'
                      ? 'Live Class Slot Active'
                      : 'Scheduled Live Class'}
                  </span>
                </div>

                <h2 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-white leading-snug">
                  {currentLecture.title}
                </h2>

                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarBlank size={14} className="text-blue-300" />
                    {currentLecture.scheduledAt
                      ? new Date(currentLecture.scheduledAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : 'Schedule TBA'}
                  </span>
                  <span>•</span>
                  <span>Mentor: {course.instructor}</span>
                  {batch?.name && (
                    <>
                      <span>•</span>
                      <span>{batch.name}</span>
                    </>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-white/10 text-xs text-slate-300 leading-relaxed space-y-1.5">
                  <p className="font-bold text-white">Live Streaming Room Placeholder</p>
                  <p>
                    The interactive live-streaming classroom is not connected yet. Once this live session concludes, its recording will be automatically published under <strong className="text-emerald-300">Recorded Classes</strong>.
                  </p>
                  {currentLecture.streamRoomRef && (
                    <p className="text-[11px] font-mono text-blue-300 pt-1">
                      Room Hook: {currentLecture.streamRoomRef}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
          <div
            ref={playerContainerRef}
            className="relative w-full bg-slate-950 aspect-video max-h-[72vh] flex items-center justify-center overflow-hidden group select-none"
          >
            <video
              ref={videoRef}
              src={videoSrc}
              poster={course.thumbnail || undefined}
              preload="metadata"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onDurationChange={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => {
                setIsPlaying(false)
                if (videoRef.current) {
                  persistPlayback(currentLecture, videoRef.current.currentTime, videoRef.current.duration)
                }
              }}
              onEnded={handleVideoEnded}
              onError={() => {
                console.warn('Video load error on:', videoSrc)
                setIsPlaying(false)
              }}
              onClick={togglePlay}
              className="w-full h-full object-contain cursor-pointer"
            />

            {/* Big Central Play Button overlay when paused */}
            {!isPlaying && (
              <button
                type="button"
                onClick={togglePlay}
                className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] transition-all cursor-pointer group-hover:bg-slate-950/50"
              >
                <div className="w-16 sm:w-20 h-16 sm:h-20 rounded-full bg-white/95 text-slate-900 shadow-2xl flex items-center justify-center transform transition-transform group-hover:scale-110">
                  <Play size={28} weight="fill" className="ml-1 text-slate-900" />
                </div>
              </button>
            )}

            {/* Top Video Overlay: Lecture Title */}
            <div className="absolute top-0 inset-x-0 p-4 bg-linear-to-b from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between text-white text-xs sm:text-sm">
              <span className="font-bold truncate max-w-lg">{currentLecture.title}</span>
              <span className="text-xs text-slate-300">{course.instructor}</span>
            </div>

            {/* Bottom Video Controls Overlay */}
            <div
              className={`absolute bottom-0 inset-x-0 p-3 sm:p-4 bg-linear-to-t from-black/90 via-black/55 to-transparent transition-opacity flex flex-col gap-2 ${
                speedMenuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              {/* Scrubbing timeline with watched progress fill */}
              {(() => {
                const playedPercent =
                  duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
                return (
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.1}
                    value={currentTime}
                    onChange={handleSeek}
                    aria-label="Seek video timeline"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #2563eb ${playedPercent}%, rgba(255, 255, 255, 0.28) ${playedPercent}%, rgba(255, 255, 255, 0.28) 100%)`,
                    }}
                    className="w-full h-1.5 hover:h-2 transition-all rounded-full appearance-none cursor-pointer accent-white [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-blue-500 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-500"
                  />
                )
              })()}

              {/* Controls bar */}
              <div className="flex items-center justify-between text-white text-xs sm:text-sm">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="hover:text-blue-400 transition-colors p-1 cursor-pointer"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => skipTime(-10)}
                    className="hover:text-blue-400 transition-colors p-1 cursor-pointer flex items-center justify-center"
                    title="Rewind 10s"
                    aria-label="Rewind 10 seconds"
                  >
                    <SkipSecondsIcon direction="backward" seconds={10} />
                  </button>

                  <button
                    type="button"
                    onClick={() => skipTime(10)}
                    className="hover:text-blue-400 transition-colors p-1 cursor-pointer flex items-center justify-center"
                    title="Forward 10s"
                    aria-label="Forward 10 seconds"
                  >
                    <SkipSecondsIcon direction="forward" seconds={10} />
                  </button>

                  {/* Volume */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="hover:text-blue-400 p-1 cursor-pointer"
                      aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
                    >
                      {isMuted || volume === 0 ? (
                        <SpeakerSlash size={16} weight="fill" />
                      ) : (
                        <SpeakerHigh size={16} weight="fill" />
                      )}
                    </button>
                    {(() => {
                      const volumePercent = isMuted
                        ? 0
                        : Math.min(100, Math.max(0, volume * 100))
                      return (
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          aria-label="Volume"
                          style={{
                            background: `linear-gradient(to right, #60a5fa 0%, #3b82f6 ${volumePercent}%, rgba(255, 255, 255, 0.28) ${volumePercent}%, rgba(255, 255, 255, 0.28) 100%)`,
                          }}
                          className="w-16 h-1 rounded-full appearance-none cursor-pointer accent-white hidden sm:inline-block [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow"
                        />
                      )
                    })()}
                  </div>

                  <span className="text-[11px] sm:text-xs text-slate-300 ml-1 tabular-nums">
                    {formatTime(currentTime)} / {formatTime(duration || 0)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Playback speed drop-up selector */}
                  <div className="relative" ref={speedMenuRef}>
                    {speedMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Playback speed"
                        className="absolute bottom-full right-0 mb-2.5 w-32 rounded-xl bg-slate-900/95 backdrop-blur-md border border-white/15 shadow-2xl p-1.5 z-30"
                      >
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Speed
                        </div>
                        {[0.75, 1, 1.25, 1.5, 2].map((r) => {
                          const active = playbackRate === r
                          return (
                            <button
                              key={r}
                              type="button"
                              role="menuitemradio"
                              aria-checked={active}
                              onClick={() => {
                                handleRateChange(r)
                                setSpeedMenuOpen(false)
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#155EEF] text-white'
                                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <span>{r}x</span>
                              {active ? (
                                <Check size={12} weight="bold" />
                              ) : r === 1 ? (
                                <span className="text-[10px] text-slate-400">Normal</span>
                              ) : null}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setSpeedMenuOpen((prev) => !prev)}
                      aria-haspopup="menu"
                      aria-expanded={speedMenuOpen}
                      title="Playback speed"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        speedMenuOpen || playbackRate !== 1
                          ? 'bg-[#155EEF] text-white'
                          : 'bg-white/15 hover:bg-white/25 text-white'
                      }`}
                    >
                      <span>{playbackRate}x</span>
                      <CaretUp
                        size={11}
                        weight="bold"
                        className={`transition-transform duration-150 ${
                          speedMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {/* Fullscreen */}
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="hover:text-blue-400 p-1 cursor-pointer"
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  >
                    {isFullscreen ? <CornersIn size={18} /> : <CornersOut size={18} />}
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}

          {/* ════════════════════════════════════════════════════════════════════
              3. UDEMY-STYLE NAV TABS BAR (Overview, Q&A, Notes, Announcements...)
             ════════════════════════════════════════════════════════════════════ */}
          <div className="bg-white border-b border-slate-200 px-4 sm:px-8">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-2 text-xs sm:text-sm font-semibold text-slate-600">
              {/* Search course content */}
              <div className="relative mr-2 shrink-0">
                <MagnifyingGlass
                  size={14}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchContentQuery}
                  onChange={(e) => setSearchContentQuery(e.target.value)}
                  placeholder="Search course content..."
                  className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] w-40 sm:w-48"
                />
              </div>

              {[
                { id: 'overview', label: 'Overview' },
                { id: 'qa', label: 'Q&A' },
                { id: 'notes', label: 'Notes' },
                { id: 'announcements', label: 'Announcements' },
                { id: 'reviews', label: 'Reviews' },
                { id: 'tools', label: 'Learning Tools' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`px-3 py-2 border-b-2 transition-colors cursor-pointer shrink-0 font-bold ${
                    activeTab === tab.id
                      ? 'border-[#0056D2] text-[#0056D2]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════════════
              4. TAB CONTENT PANELS (MATCHING SCREENSHOT OVERVIEW)
             ════════════════════════════════════════════════════════════════════ */}
          <div className="flex-1 p-4 sm:p-8 max-w-5xl">
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Course Headline */}
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] leading-snug">
                    {course.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                    {course.description ||
                      'Master modern engineering and product architecture with hands-on projects, modular design patterns, and mentor feedback.'}
                  </p>
                </div>

                {/* Instructor & Meta Details Row (Coursera/Udemy style) */}
                <div className="flex items-center gap-4 pb-6 border-b border-slate-200 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-linear-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center overflow-hidden border border-slate-200">
                      {course.instructorAvatar ? (
                        <img
                          src={course.instructorAvatar}
                          alt={course.instructor}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        course.instructor.charAt(0)
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{course.instructor}</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0056D2] border border-blue-200/60 text-[10px] font-bold">
                          Lead Mentor
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 text-amber-500 font-bold">
                          <Star size={13} weight="fill" />
                          <span className="text-slate-800">{course.rating || 4.8}</span>
                        </span>
                        <span>•</span>
                        <span>{(course.reviews || 312).toLocaleString()} reviews</span>
                        <span>•</span>
                        <span>{course.duration || '48 Hours'} total</span>
                      </div>
                    </div>
                  </div>
                </div>



                {/* Schedule Learning Time Card (from screenshot) */}
                {showScheduleBanner && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0056D2] flex items-center justify-center shrink-0 border border-blue-200/60 mt-0.5">
                        <CalendarBlank size={20} weight="duotone" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                          Schedule learning time
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                          Learning a little each day adds up. Research shows that students who make learning a daily habit are 3x more likely to reach their career goals. Set time aside and get calendar reminders.
                        </p>
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => showToast.success('Learning reminder added to your student profile!')}
                            className="px-3 py-1.5 rounded-lg bg-[#0056D2] text-white text-xs font-bold hover:bg-[#00419e] cursor-pointer transition-colors"
                          >
                            Set Reminder
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowScheduleBanner(false)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer transition-colors"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* By the numbers (from screenshot) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                    By the numbers
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block mb-0.5">Skill level</span>
                      <span className="font-bold text-slate-800 text-sm">{course.level || 'Beginner'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">Students enrolled</span>
                      <span className="font-bold text-slate-800 text-sm">
                        {((course.reviews || 200) * 8 + 420).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">Lectures count</span>
                      <span className="font-bold text-slate-800 text-sm">{totalLecturesCount} lectures</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">Video duration</span>
                      <span className="font-bold text-slate-800 text-sm">{course.duration || '48 Hours'}</span>
                    </div>
                  </div>
                </div>

                {/* What you'll learn checklist */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-3">
                  <h4 className="text-sm font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                    What you will master in this program
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                    {(course.skills && course.skills.length > 0
                      ? course.skills
                      : ['Full Stack Architecture', 'RESTful API Engineering', 'Database Design', 'Cloud Deployment']
                    ).map((skill, sidx) => (
                      <div key={sidx} className="flex items-start gap-2">
                        <Check size={14} weight="bold" className="text-emerald-600 mt-0.5 shrink-0" />
                        <span>Build production-grade systems using {skill} with verified capstone proof of work.</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Q&A TAB */}
            {activeTab === 'qa' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                      Questions & Mentor Answers
                    </h3>
                    <p className="text-xs text-slate-500">
                      Search existing technical answers or ask mentors and fellow students directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAskingQa(!isAskingQa)}
                    className="px-4 py-2 rounded-xl bg-[#0056D2] text-white text-xs font-bold hover:bg-[#00419e] transition-colors cursor-pointer"
                  >
                    {isAskingQa ? 'Cancel' : 'Ask a New Question'}
                  </button>
                </div>

                {/* Ask Question Form */}
                {isAskingQa && (
                  <form onSubmit={handleAddQuestion} className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-3">
                    <h4 className="text-xs font-bold text-slate-900">Your Technical Question</h4>
                    <input
                      type="text"
                      value={newQuestionTitle}
                      onChange={(e) => setNewQuestionTitle(e.target.value)}
                      placeholder="e.g. How does cache revalidation work in this lecture?"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2]"
                      required
                    />
                    <textarea
                      value={newQuestionBody}
                      onChange={(e) => setNewQuestionBody(e.target.value)}
                      placeholder="Add code snippet or details about the error..."
                      rows={3}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#0056D2] text-white text-xs font-bold hover:bg-[#00419e] cursor-pointer"
                    >
                      Post Question
                    </button>
                  </form>
                )}

                {/* Q&A List */}
                <div className="space-y-4">
                  {qaList.map((qa) => (
                    <div key={qa.id} className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 font-bold text-[11px] text-slate-700 flex items-center justify-center">
                            {qa.author.charAt(0)}
                          </div>
                          <span className="text-xs font-bold text-slate-900">{qa.author}</span>
                          <span className="text-[10px] text-slate-400">• {qa.timestamp}</span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-bold bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200">
                          <ThumbsUp size={12} />
                          <span>{qa.votes}</span>
                        </span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">{qa.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{qa.body}</p>

                      {qa.answered && (
                        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-slate-700 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0056D2]">
                            <GraduationCap size={14} weight="bold" />
                            <span>Instructor Response</span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{qa.answer}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* NOTES TAB */}
            {activeTab === 'notes' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                    Your Personal Study Notes
                  </h3>
                  <p className="text-xs text-slate-500">
                    Create notes timestamped to the exact second in the video. Click any timestamp to jump directly to that point.
                  </p>
                </div>

                <form onSubmit={handleAddNote} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Create note at current timestamp</span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0056D2] font-mono">
                      {formatTime(currentTime)}
                    </span>
                  </div>
                  <textarea
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Type your notes or key takeaways here..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2]"
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#0056D2] text-white text-xs font-bold hover:bg-[#00419e] cursor-pointer"
                  >
                    Save Note
                  </button>
                </form>

                <div className="space-y-3">
                  {notesList.map((note) => (
                    <div key={note.id} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (videoRef.current) {
                              videoRef.current.currentTime = note.time
                              videoRef.current.play().catch(() => {})
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#0056D2] bg-blue-50 px-2 py-0.5 rounded border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                        >
                          <Play size={10} weight="fill" />
                          <span>{note.timeFormatted}</span>
                        </button>
                        <p className="text-xs text-slate-700 leading-relaxed pt-1">{note.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ANNOUNCEMENTS TAB */}
            {activeTab === 'announcements' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                    Instructor Announcements
                  </h3>
                  <p className="text-xs text-slate-500">
                    Important curriculum updates, live mentor session schedules, and release notes.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">Weekend Live Hackathon & System Design Q&A</span>
                    <span className="text-slate-400">3 days ago</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Join us this Saturday at 11:00 AM IST for our live code-along session. We will build a distributed task queue with Redis and Node.js. Meeting links have been dispatched to enrolled student emails.
                  </p>
                </div>
              </div>
            )}

            {/* REVIEWS TAB */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="flex items-center text-amber-500 font-extrabold text-2xl">
                    <Star size={24} weight="fill" />
                    <span className="ml-1 text-slate-900">{course.rating || 4.8}</span>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    Course rating based on {(course.reviews || 312).toLocaleString()} verified reviews
                  </span>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">Karthik V.</span>
                    <span className="text-slate-400">Oct 2026</span>
                  </div>
                  <div className="flex items-center text-amber-500 text-xs">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={12} weight="fill" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    The syllabus is extraordinarily up to date. We built real production-grade code with TypeScript, Next.js, and PostgreSQL. Mentors reviewed my pull requests with actionable feedback.
                  </p>
                </div>
              </div>
            )}

            {/* LEARNING TOOLS TAB */}
            {activeTab === 'tools' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
                    Student Resources & CLI Tools
                  </h3>
                  <p className="text-xs text-slate-500">
                    Download starter kits, GitHub repository boilerplates, and cheat sheets.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
                    <h4 className="font-bold text-slate-900">GitHub Starter Template</h4>
                    <p className="text-slate-500 text-[11px]">
                      Complete boilerplate with TypeScript, Tailwind CSS, ESLint, and Docker Compose.
                    </p>
                    <button
                      type="button"
                      onClick={() => showToast.success('Repository link copied!')}
                      className="inline-flex items-center gap-1.5 font-bold text-[#0056D2] hover:underline"
                    >
                      <DownloadSimple size={14} weight="bold" />
                      <span>Download Starter Kit</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
                    <h4 className="font-bold text-slate-900">API Documentation Cheat Sheet</h4>
                    <p className="text-slate-500 text-[11px]">
                      Quick reference card for REST conventions, status codes, and JWT handling.
                    </p>
                    <button
                      type="button"
                      onClick={() => showToast.success('Documentation cheat sheet opened!')}
                      className="inline-flex items-center gap-1.5 font-bold text-[#0056D2] hover:underline"
                    >
                      <DownloadSimple size={14} weight="bold" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── RIGHT COLUMN: UDEMY-STYLE "COURSE CONTENT" SYLLABUS ACCORDION ── */}
        {sidebarOpen && (
          <aside className="w-full lg:w-95 xl:w-105 bg-white border-l border-slate-200 flex flex-col shrink-0 select-none">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 space-y-3 bg-slate-50/70">
              <div className="flex items-center justify-between">
                <span className="font-['Plus_Jakarta_Sans'] font-bold text-slate-900 text-sm">
                  Course content
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
                  title="Close sidebar"
                >
                  <X size={16} weight="bold" />
                </button>
              </div>
              {upcomingCount > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  {[
                    { key: 'all', label: `All (${allLectures.length})` },
                    { key: 'recorded', label: `Recorded (${recordedCount})` },
                    { key: 'upcoming', label: `Live (${upcomingCount})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSidebarFilter(tab.key as typeof sidebarFilter)}
                      className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                        sidebarFilter === tab.key
                          ? 'bg-[#0056D2] text-white border-[#0056D2]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Accordions List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200 max-h-[calc(100vh-64px)]">
              {sections.map((section, sidx) => {
                const isOpen = openSections.has(sidx)
                const rawLectures = section.lectures || []
                const lectures = rawLectures.filter((l) => {
                  if (sidebarFilter === 'recorded') return !l.sessionStatus || l.sessionStatus === 'RECORDED'
                  if (sidebarFilter === 'upcoming')
                    return l.sessionStatus === 'UPCOMING' || l.sessionStatus === 'LIVE_NOW'
                  return true
                })
                if (lectures.length === 0) return null
                const completedInSection = rawLectures.filter((l) => completedLectures.has(l.id)).length

                return (
                  <div key={sidx} className="bg-white">
                    {/* Section Header Button */}
                    <button
                      type="button"
                      onClick={() => toggleSection(sidx)}
                      className="w-full p-4 flex items-start justify-between gap-3 text-left bg-slate-50/60 hover:bg-slate-100/70 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <h4 className="text-xs font-bold text-slate-900 leading-snug">
                          {section.module}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                          <span>
                            {completedInSection} / {lectures.length}
                          </span>
                          <span>•</span>
                          <span>{section.duration}</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-slate-500 pt-0.5">
                        {isOpen ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}
                      </div>
                    </button>

                    {/* Section Lectures */}
                    {isOpen && (
                      <div className="divide-y divide-slate-100 bg-white">
                        {lectures.map((lecture) => {
                          const isCurrent = currentLecture.id === lecture.id
                          const isDone = completedLectures.has(lecture.id)

                          return (
                            <div
                              key={lecture.id}
                              onClick={() => handleSelectLecture(lecture, sidx)}
                              className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${
                                isCurrent
                                  ? 'bg-blue-50/80 border-l-4 border-l-[#0056D2]'
                                  : 'hover:bg-slate-50'
                              }`}
                            >
                              {/* Checkbox */}
                              <button
                                type="button"
                                onClick={(e) => toggleCompleteLecture(lecture.id, e)}
                                className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                                title={isDone ? 'Mark as incomplete' : 'Mark as complete'}
                              >
                                {isDone ? (
                                  <CheckCircle size={18} weight="fill" className="text-emerald-600" />
                                ) : (
                                  <Circle size={18} weight="bold" className="text-slate-300 hover:text-slate-500" />
                                )}
                              </button>

                              {/* Lecture Title & Duration */}
                              <div className="flex-1 min-w-0">
                                <h5
                                  className={`text-xs leading-snug ${
                                    isCurrent ? 'font-bold text-[#0056D2]' : 'font-medium text-slate-800'
                                  }`}
                                >
                                  {lecture.title}
                                </h5>

                                <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-slate-400 mt-1">
                                  {lecture.sessionStatus === 'UPCOMING' || lecture.sessionStatus === 'LIVE_NOW' ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                                      <Broadcast size={10} weight="bold" />
                                      <span>
                                        {lecture.scheduledAt
                                          ? new Date(lecture.scheduledAt).toLocaleDateString('en-IN', {
                                              month: 'short',
                                              day: 'numeric',
                                            })
                                          : 'Live'}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                                      <VideoCamera size={10} weight="fill" />
                                      <span>Recorded</span>
                                    </span>
                                  )}
                                  <span>{lecture.duration}</span>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </aside>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          5. FOOTER (DARK THEME MATCHING UDEMY SCREENSHOT)
         ══════════════════════════════════════════════════════════════════════ */}
      <footer className="bg-[#1c1d1f] text-slate-400 text-xs py-8 px-4 sm:px-8 border-t border-white/10 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-sm text-white">CareerCatch</span>
            <span>•</span>
            <span>&copy; {new Date().getFullYear()} CareerCatch Technologies Pvt Ltd.</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400 text-xs">
            <Link href="/my-learning" className="hover:text-white transition-colors">
              My Learning
            </Link>
            <Link href="/courses" className="hover:text-white transition-colors">
              Explore Programs
            </Link>
            <Link href="/student/notifications" className="hover:text-white transition-colors">
              Notifications
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
