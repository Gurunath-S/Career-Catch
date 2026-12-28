import { useState, useEffect, useCallback, type FormEvent, type ChangeEvent, type KeyboardEvent } from 'react'
import { Course, CourseBatch, ClassSession, CourseDeliveryMode } from '@careercatch/shared-types'
import { adminApi, resolveAdminAssetUrl } from '../../services/adminApi'
import { showToast } from '../../lib/toast'
import { CourseCohortsManager } from './CourseCohortsManager'
import {
  AdminCard,
  DetailActionBar,
} from '../../components/ui/AdminPrimitives'
import {
  ArrowLeft,
  Plus,
  Trash,
  FloppyDisk,
  GraduationCap,
  FilmStrip,
  Clock,
  CurrencyInr,
  Tag,
  Eye,
  Archive,
} from '@phosphor-icons/react'

interface SyllabusLesson {
  title: string
  duration: string
  videoUrl?: string
  isPreview?: boolean
}

interface SyllabusModule {
  title: string
  summary?: string
  lessons: SyllabusLesson[]
}

interface CourseEditorProps {
  course?: Course | null
  onClose: () => void
  onSaved: () => void
}

const CATEGORIES = [
  'Development',
  'Cloud & DevOps',
  'Data Science & AI',
  'UI/UX Design',
  'Cybersecurity',
  'Product Management',
  'Business',
]

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']

const DEFAULT_MODULES: SyllabusModule[] = [
  {
    title: 'Module 1: Foundations & Architecture',
    summary: 'Core paradigms, setting up development environment, and core workflows.',
    lessons: [
      { title: 'Environment Setup & Orientation', duration: '15m', isPreview: true },
      { title: 'Core Principles & Best Practices', duration: '30m', isPreview: false },
    ],
  },
]

const INPUT_CLASS =
  'w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900'

export function CourseEditor({ course, onClose, onSaved }: CourseEditorProps) {
  const isEditing = Boolean(course?.id)

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [level, setLevel] = useState('BEGINNER')
  const [deliveryMode, setDeliveryMode] = useState<CourseDeliveryMode>('LIVE')
  const [duration, setDuration] = useState('12 Months • Live Cohort')
  const [durationMonths, setDurationMonths] = useState('12')
  const [scheduleSummary, setScheduleSummary] = useState('Mon, Wed, Fri · 7:30 PM – 9:30 PM IST')
  const [batches, setBatches] = useState<CourseBatch[]>([])
  const [sessions, setSessions] = useState<ClassSession[]>([])
  const [price, setPrice] = useState('4999')
  const [originalPrice, setOriginalPrice] = useState('9999')
  const [instructor, setInstructor] = useState('')
  const [instructorAvatar, setInstructorAvatar] = useState('')
  const [thumbnail, setThumbnail] = useState('')
  const [partner, setPartner] = useState('')
  const [certificateType, setCertificateType] = useState('CareerCatch Professional Certification')
  const [description, setDescription] = useState('')
  const [skills, setSkills] = useState<string[]>([])
  const [skillInput, setSkillInput] = useState('')
  const [isPublished, setIsPublished] = useState(false)
  const [isArchived, setIsArchived] = useState(false)
  const [modules, setModules] = useState<SyllabusModule[]>(DEFAULT_MODULES)

  const [submitting, setSubmitting] = useState(false)

  const loadAdminCourseDetails = useCallback(async () => {
    if (!course?.id) return
    try {
      const full = await adminApi.getCourseAdmin(course.id)
      setBatches(full.batches || [])
      setSessions(full.sessions || [])
    } catch {
      // ignore if endpoint unavailable
    }
  }, [course?.id])

  useEffect(() => {
    if (course) {
      setTitle(course.title || '')
      setSlug(course.slug || '')
      setCategory(course.category || CATEGORIES[0])
      setLevel(course.level ? String(course.level).toUpperCase() : 'BEGINNER')
      setDeliveryMode(course.deliveryMode || 'LIVE')
      setDuration(course.duration || '12 Months • Live Cohort')
      setDurationMonths(course.durationMonths ? String(course.durationMonths) : '')
      setScheduleSummary(course.scheduleSummary || '')
      setBatches(course.batches || [])
      setSessions(course.sessions || [])
      void loadAdminCourseDetails()
      setPrice(String(course.price ?? 4999))
      setOriginalPrice(String(course.originalPrice ?? 9999))
      setInstructor(course.instructor || '')
      setInstructorAvatar(course.instructorAvatar || '')
      setThumbnail(course.thumbnail || '')
      setPartner(course.partner || '')
      setCertificateType(course.certificateType || 'CareerCatch Professional Certification')
      setDescription(course.description || '')
      setSkills(Array.isArray(course.skills) ? course.skills : [])
      setIsPublished(Boolean(course.isPublished))
      setIsArchived(Boolean(course.isArchived))

      if (course.syllabus) {
        if (Array.isArray(course.syllabus)) {
          setModules(course.syllabus)
        } else if (
          typeof course.syllabus === 'object' &&
          course.syllabus !== null &&
          'modules' in (course.syllabus as Record<string, unknown>)
        ) {
          setModules((course.syllabus as { modules?: SyllabusModule[] }).modules || [])
        }
      } else {
        setModules(DEFAULT_MODULES)
      }
    } else {
      setTitle('')
      setSlug('')
      setCategory(CATEGORIES[0])
      setLevel('BEGINNER')
      setDeliveryMode('LIVE')
      setDuration('12 Months • Live Cohort')
      setDurationMonths('12')
      setScheduleSummary('Mon, Wed, Fri · 7:30 PM – 9:30 PM IST')
      setBatches([])
      setSessions([])
      setPrice('4999')
      setOriginalPrice('9999')
      setInstructor('')
      setInstructorAvatar('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150')
      setThumbnail('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800')
      setPartner('')
      setCertificateType('CareerCatch Professional Certification')
      setDescription('')
      setSkills(['Full Stack', 'System Architecture', 'Production Ready'])
      setIsPublished(false)
      setIsArchived(false)
      setModules(DEFAULT_MODULES)
    }
  }, [course, loadAdminCourseDetails])

  const generateSlug = (val: string) => {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }

  const handleTitleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setTitle(val)
    if (!isEditing || !slug) {
      setSlug(generateSlug(val))
    }
  }

  const handleAddSkill = (e: KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ',') && skillInput.trim()) {
      e.preventDefault()
      const newTag = skillInput.trim().replace(/^,+|,+$/g, '')
      if (newTag && !skills.includes(newTag)) {
        setSkills([...skills, newTag])
      }
      setSkillInput('')
    }
  }

  const handleRemoveSkill = (tag: string) => {
    setSkills(skills.filter((s) => s !== tag))
  }

  const handleAddModule = () => {
    setModules((prev) => [
      ...prev,
      {
        title: `Module ${prev.length + 1}: Next Concept Block`,
        summary: '',
        lessons: [{ title: 'Lesson 1: Overview', duration: '20m', isPreview: false }],
      },
    ])
  }

  const handleRemoveModule = (modIdx: number) => {
    if (modules.length <= 1) {
      showToast.error('A course requires at least one curriculum module.')
      return
    }
    setModules((prev) => prev.filter((_, idx) => idx !== modIdx))
  }

  const handleUpdateModuleField = (modIdx: number, field: 'title' | 'summary', val: string) => {
    setModules((prev) =>
      prev.map((mod, idx) => (idx === modIdx ? { ...mod, [field]: val } : mod))
    )
  }

  const handleAddLesson = (modIdx: number) => {
    setModules((prev) =>
      prev.map((mod, idx) =>
        idx === modIdx
          ? {
              ...mod,
              lessons: [
                ...mod.lessons,
                {
                  title: `Lesson ${mod.lessons.length + 1}: Topic`,
                  duration: '20m',
                  isPreview: false,
                },
              ],
            }
          : mod
      )
    )
  }

  const handleRemoveLesson = (modIdx: number, lessonIdx: number) => {
    setModules((prev) =>
      prev.map((mod, idx) =>
        idx === modIdx
          ? { ...mod, lessons: mod.lessons.filter((_, lIdx) => lIdx !== lessonIdx) }
          : mod
      )
    )
  }

  const handleUpdateLesson = (
    modIdx: number,
    lessonIdx: number,
    field: keyof SyllabusLesson,
    val: string | boolean
  ) => {
    setModules((prev) =>
      prev.map((mod, idx) =>
        idx === modIdx
          ? {
              ...mod,
              lessons: mod.lessons.map((lesson, lIdx) =>
                lIdx === lessonIdx ? { ...lesson, [field]: val } : lesson
              ),
            }
          : mod
      )
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      if (!title.trim()) throw new Error('Course title is required')
      const resolvedSlug = isEditing && slug.trim() ? slug.trim() : generateSlug(title)
      if (!resolvedSlug) {
        throw new Error('Course title must include letters or numbers')
      }
      if (!instructor.trim()) throw new Error('Instructor name is required')

      const parsedPrice = parseFloat(price)
      const parsedOriginal = parseFloat(originalPrice)
      if (isNaN(parsedPrice) || parsedPrice < 0) throw new Error('Valid price is required')
      if (isNaN(parsedOriginal) || parsedOriginal < 0) {
        throw new Error('Valid original price is required')
      }

      const coursePayload: Partial<Course> = {
        title: title.trim(),
        slug: resolvedSlug,
        category,
        level: level as Course['level'],
        deliveryMode,
        duration: duration.trim(),
        durationMonths: durationMonths ? parseInt(durationMonths, 10) : null,
        scheduleSummary: scheduleSummary.trim() || null,
        price: parsedPrice,
        originalPrice: parsedOriginal,
        instructor: instructor.trim(),
        instructorAvatar: instructorAvatar.trim() || null,
        thumbnail: thumbnail.trim() || null,
        partner: partner.trim() || null,
        certificateType: certificateType.trim() || null,
        description: description.trim() || null,
        skills,
        isPublished: isArchived ? false : isPublished,
        isArchived,
        syllabus: modules,
      }

      if (isEditing && course?.id) {
        await adminApi.updateCourse(course.id, coursePayload)
        showToast.success(`Course "${title.trim()}" updated successfully!`)
      } else {
        await adminApi.createCourse(coursePayload)
        showToast.success(`Course "${title.trim()}" created successfully!`)
      }

      onSaved()
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save course'
      showToast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const totalLessons = modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)
  const currentStatus = isArchived ? 'ARCHIVED' : isPublished ? 'LIVE' : 'DRAFT'
  const parsedPrice = parseFloat(price)
  const parsedOriginal = parseFloat(originalPrice)
  const discountPercent =
    !isNaN(parsedPrice) && !isNaN(parsedOriginal) && parsedOriginal > parsedPrice && parsedOriginal > 0
      ? Math.round(((parsedOriginal - parsedPrice) / parsedOriginal) * 100)
      : 0

  return (
    <form onSubmit={handleSubmit} className="space-y-5 w-full min-w-0">
      {/* Top Action & Context Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1677FF] flex items-center justify-center text-white shadow-sm shadow-[#1677FF]/25 shrink-0">
              <GraduationCap size={19} weight="bold" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                {isEditing
                  ? `Course ID: #${course?.id}`
                  : 'Define metadata, curriculum modules, streaming lessons, and pricing.'}
              </p>
            </div>
          </div>
        </div>

        <DetailActionBar
          status={currentStatus}
          actions={
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft size={14} weight="bold" />
                <span>Back to Courses</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold shadow-sm shadow-[#1677FF]/25 transition-colors cursor-pointer disabled:opacity-50"
              >
                <FloppyDisk size={15} weight="bold" />
                <span>
                  {submitting ? 'Saving Course...' : isEditing ? 'Update Course' : 'Create Course'}
                </span>
              </button>
            </>
          }
        />
      </div>

      {/* Main 12-Column Editor Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Main Column: Metadata & Curriculum Tree */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Section 1: Core Essentials */}
          <AdminCard
            title="Core Essentials & Classification"
            subtitle="Course title, category, difficulty level, and target skills"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5 md:col-span-3">
                <label className="text-xs font-semibold text-slate-700">Course Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={handleTitleChange}
                  placeholder="e.g. Production Full Stack Engineering with Next.js & Node"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Primary Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Target Level *</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Display Duration *</label>
                <input
                  type="text"
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 12 Months • Live Cohort"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Delivery Format *</label>
                <select
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value as CourseDeliveryMode)}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  <option value="LIVE">LIVE (Live Cohort + Auto-Recorded)</option>
                  <option value="RECORDED">RECORDED (Self-Paced Recorded)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Duration (Months)</label>
                <input
                  type="number"
                  min="1"
                  max="36"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  placeholder="e.g. 12"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Default Class Schedule</label>
                <input
                  type="text"
                  value={scheduleSummary}
                  onChange={(e) => setScheduleSummary(e.target.value)}
                  placeholder="Mon, Wed, Fri · 7:30 PM IST"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5 md:col-span-3">
                <label className="text-xs font-semibold text-slate-700">
                  Course Overview & Syllabus Summary
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Comprehensive breakdown of what students will master throughout this curriculum..."
                  className={`${INPUT_CLASS} leading-relaxed`}
                />
              </div>

              <div className="space-y-1.5 md:col-span-3">
                <label className="text-xs font-semibold text-slate-700">
                  Target Skills (Type and press Enter or comma)
                </label>
                <div className="flex flex-wrap items-center gap-1.5 p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl min-h-[44px]">
                  {skills.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 px-2.5 py-1 rounded-lg shadow-2xs"
                    >
                      <Tag size={12} className="text-[#1677FF]" />
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(tag)}
                        className="text-slate-400 hover:text-rose-600 transition-colors ml-0.5 cursor-pointer"
                        aria-label={`Remove ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleAddSkill}
                    placeholder={
                      skills.length === 0 ? 'e.g. Next.js, Docker, Kubernetes...' : 'Add skill...'
                    }
                    className="flex-1 min-w-[140px] text-xs bg-transparent focus:outline-none px-1.5 text-slate-900"
                  />
                </div>
              </div>
            </div>
          </AdminCard>

          {/* Section 2: Curriculum Studio */}
          <AdminCard
            title="Curriculum Studio & Streaming Lessons"
            subtitle={`${modules.length} Module${modules.length !== 1 ? 's' : ''} • ${totalLessons} Lesson${totalLessons !== 1 ? 's' : ''} configured`}
            action={
              <button
                type="button"
                onClick={handleAddModule}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677FF] hover:text-[#0F62E6] bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <Plus size={14} weight="bold" />
                <span>Add Module</span>
              </button>
            }
          >
            <div className="space-y-4">
              {modules.map((mod, modIdx) => (
                <div
                  key={modIdx}
                  className="bg-slate-50/75 border border-slate-200/85 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-[#1677FF] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {modIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={mod.title}
                        onChange={(e) => handleUpdateModuleField(modIdx, 'title', e.target.value)}
                        placeholder={`Module ${modIdx + 1} Title`}
                        className="flex-1 text-xs font-bold text-slate-900 bg-white border border-slate-200 px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveModule(modIdx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Remove Module"
                    >
                      <Trash size={15} />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={mod.summary || ''}
                    onChange={(e) => handleUpdateModuleField(modIdx, 'summary', e.target.value)}
                    placeholder="Short summary of skills acquired in this module..."
                    className="w-full text-[11px] text-slate-600 bg-white border border-slate-200/80 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF]"
                  />

                  <div className="space-y-2 pl-4 border-l-2 border-slate-200 pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Module Lessons ({mod.lessons?.length || 0})
                    </span>

                    {mod.lessons.map((lesson, lessonIdx) => (
                      <div
                        key={lessonIdx}
                        className="bg-white border border-slate-200/80 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center gap-2.5"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <FilmStrip size={15} className="text-slate-400 shrink-0" />
                          <input
                            type="text"
                            value={lesson.title}
                            onChange={(e) =>
                              handleUpdateLesson(modIdx, lessonIdx, 'title', e.target.value)
                            }
                            placeholder="Lesson Title"
                            className="flex-1 min-w-0 text-xs text-slate-800 font-medium focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="flex items-center gap-1">
                            <Clock size={13} className="text-slate-400" />
                            <input
                              type="text"
                              value={lesson.duration}
                              onChange={(e) =>
                                handleUpdateLesson(modIdx, lessonIdx, 'duration', e.target.value)
                              }
                              placeholder="20m"
                              className="w-14 text-[11px] text-slate-700 border border-slate-200 rounded-md px-1.5 py-0.5 focus:outline-none font-mono"
                            />
                          </div>

                          <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={Boolean(lesson.isPreview)}
                              onChange={(e) =>
                                handleUpdateLesson(modIdx, lessonIdx, 'isPreview', e.target.checked)
                              }
                              className="rounded border-slate-300 text-[#1677FF] focus:ring-0 cursor-pointer"
                            />
                            <span>Free Preview</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleRemoveLesson(modIdx, lessonIdx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Remove Lesson"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => handleAddLesson(modIdx)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677FF] hover:text-[#0F62E6] pt-1 cursor-pointer"
                    >
                      <Plus size={12} weight="bold" />
                      <span>Add Lesson to Module {modIdx + 1}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          {isEditing && course?.id && (
            <CourseCohortsManager
              courseId={course.id}
              deliveryMode={deliveryMode}
              defaultSchedule={scheduleSummary}
              batches={batches}
              sessions={sessions}
              onRefresh={loadAdminCourseDetails}
            />
          )}
        </div>

        {/* Right Side Column: Pricing, Faculty/Media, Lifecycle */}
        <div className="lg:col-span-4 space-y-5 min-w-0">
          {/* Pricing & Commercials */}
          <AdminCard
            title="Commercials & Credentials"
            subtitle="Tuition pricing and partner certificate"
            action={
              discountPercent > 0 ? (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/70">
                  {discountPercent}% OFF
                </span>
              ) : undefined
            }
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Discounted / Offer Price (INR) *
                </label>
                <div className="relative">
                  <CurrencyInr size={15} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="4999"
                    className={`${INPUT_CLASS} pl-8`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Original Listing Price (INR) *
                </label>
                <div className="relative">
                  <CurrencyInr size={15} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="9999"
                    className={`${INPUT_CLASS} pl-8`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Certification Name</label>
                <input
                  type="text"
                  value={certificateType}
                  onChange={(e) => setCertificateType(e.target.value)}
                  placeholder="CareerCatch Industry Verified Certificate"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Corporate / Co-Brand Partner
                </label>
                <input
                  type="text"
                  value={partner}
                  onChange={(e) => setPartner(e.target.value)}
                  placeholder="e.g. AWS Partner Network / Google Cloud"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </AdminCard>

          {/* Faculty & Course Branding */}
          <AdminCard
            title="Faculty & Course Branding"
            subtitle="Instructor details and catalog imagery"
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Lead Instructor *</label>
                <input
                  type="text"
                  required
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  placeholder="e.g. Priya Sharma, Principal Architect"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Instructor Avatar Image URL
                </label>
                <div className="flex items-center gap-2.5">
                  {instructorAvatar.trim() && (
                    <img
                      src={resolveAdminAssetUrl(instructorAvatar)}
                      alt={instructor || 'Instructor avatar'}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0 bg-slate-100"
                    />
                  )}
                  <input
                    type="text"
                    value={instructorAvatar}
                    onChange={(e) => setInstructorAvatar(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-... or /images/faculty/..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Course Thumbnail URL</label>
                <input
                  type="text"
                  value={thumbnail}
                  onChange={(e) => setThumbnail(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-... or /images/courses/..."
                  className={INPUT_CLASS}
                />
                {thumbnail.trim() && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video">
                    <img
                      src={resolveAdminAssetUrl(thumbnail)}
                      alt={title || 'Course thumbnail preview'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </AdminCard>

          {/* Publication & Archival Status */}
          <AdminCard
            title="Publication & Archival"
            subtitle="Discoverability and catalog lifecycle"
          >
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3.5 bg-slate-50/85 border border-slate-200/80 rounded-xl cursor-pointer hover:bg-slate-100/70 transition-colors">
                <input
                  type="checkbox"
                  disabled={isArchived}
                  checked={isPublished && !isArchived}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-0 cursor-pointer"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <Eye size={15} className="text-emerald-600" />
                    <span className="text-xs font-bold text-slate-900">Publish to Catalog</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Make this course visible to students on the public store and eligible for new
                    enrollments.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 bg-slate-50/85 border border-slate-200/80 rounded-xl cursor-pointer hover:bg-slate-100/70 transition-colors">
                <input
                  type="checkbox"
                  checked={isArchived}
                  onChange={(e) => {
                    const checked = e.target.checked
                    setIsArchived(checked)
                    if (checked) setIsPublished(false)
                  }}
                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-0 cursor-pointer"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <Archive size={15} className="text-amber-600" />
                    <span className="text-xs font-bold text-slate-900">Archive Course</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Soft-retire from catalog. Existing enrolled students retain permanent lifetime
                    access, but no new purchases can be made.
                  </p>
                </div>
              </label>
            </div>
          </AdminCard>

          {isEditing && course?.id && (
            <CourseCohortsManager
              courseId={course.id}
              deliveryMode={deliveryMode}
              defaultSchedule={scheduleSummary}
              batches={batches}
              sessions={sessions}
              onRefresh={loadAdminCourseDetails}
            />
          )}
        </div>
      </div>

      {/* Bottom Footer Action Bar */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200/75">
        <span className="text-xs text-slate-400 font-medium">
          {isEditing
            ? `Editing Course #${course?.id} • ${modules.length} module${modules.length !== 1 ? 's' : ''}, ${totalLessons} lesson${totalLessons !== 1 ? 's' : ''}`
            : `Drafting new course • ${modules.length} module${modules.length !== 1 ? 's' : ''}, ${totalLessons} lesson${totalLessons !== 1 ? 's' : ''}`}
        </span>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Cancel</span>
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold shadow-sm shadow-[#1677FF]/25 transition-colors cursor-pointer disabled:opacity-50"
          >
            <FloppyDisk size={15} weight="bold" />
            <span>
              {submitting ? 'Saving Course...' : isEditing ? 'Update Course' : 'Create Course'}
            </span>
          </button>
        </div>
      </div>
    </form>
  )
}
