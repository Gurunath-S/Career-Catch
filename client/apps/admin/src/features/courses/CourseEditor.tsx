import React, { useState, useEffect } from 'react'
import { Course } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import {
  X,
  Plus,
  Trash,
  FloppyDisk,
  GraduationCap,
  Sparkle,
  FilmStrip,
  Clock,
  CurrencyInr,
  Tag,
  Eye,
  Archive,
  WarningCircle,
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
  isOpen: boolean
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

export function CourseEditor({ course, isOpen, onClose, onSaved }: CourseEditorProps) {
  const isEditing = Boolean(course?.id)

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [level, setLevel] = useState('BEGINNER')
  const [duration, setDuration] = useState('8 Weeks')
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
  const [modules, setModules] = useState<SyllabusModule[]>([
    {
      title: 'Module 1: Foundations & Architecture',
      summary: 'Core paradigms, setting up development environment, and core workflows.',
      lessons: [
        { title: 'Environment Setup & Orientation', duration: '15m', isPreview: true },
        { title: 'Core Principles & Best Practices', duration: '30m', isPreview: false },
      ],
    },
  ])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (course) {
      setTitle(course.title || '')
      setSlug(course.slug || '')
      setCategory(course.category || CATEGORIES[0])
      setLevel((course.level ? String(course.level).toUpperCase() : 'BEGINNER'))
      setDuration(course.duration || '8 Weeks')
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

      // Parse syllabus if available
      if (course.syllabus) {
        if (Array.isArray(course.syllabus)) {
          setModules(course.syllabus)
        } else if (typeof course.syllabus === 'object' && course.syllabus !== null && 'modules' in (course.syllabus as any)) {
          setModules((course.syllabus as any).modules || [])
        }
      }
    } else {
      // Default initial state for new course
      setTitle('')
      setSlug('')
      setCategory(CATEGORIES[0])
      setLevel('BEGINNER')
      setDuration('8 Weeks')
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
      setModules([
        {
          title: 'Module 1: Foundations & Architecture',
          summary: 'Core paradigms, setting up development environment, and core workflows.',
          lessons: [
            { title: 'Environment Setup & Orientation', duration: '15m', isPreview: true },
            { title: 'Core Principles & Best Practices', duration: '30m', isPreview: false },
          ],
        },
      ])
    }
    setError(null)
  }, [course, isOpen])

  const generateSlug = (val: string) => {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setTitle(val)
    if (!isEditing || !slug) {
      setSlug(generateSlug(val))
    }
  }

  const handleAddSkill = (e: React.KeyboardEvent) => {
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

  // Module & Lesson management
  const handleAddModule = () => {
    setModules([
      ...modules,
      {
        title: `Module ${modules.length + 1}: Next Concept Block`,
        summary: '',
        lessons: [{ title: 'Lesson 1: Overview', duration: '20m', isPreview: false }],
      },
    ])
  }

  const handleRemoveModule = (modIdx: number) => {
    if (modules.length <= 1) {
      alert('A course requires at least one curriculum module.')
      return
    }
    setModules(modules.filter((_, idx) => idx !== modIdx))
  }

  const handleUpdateModuleTitle = (modIdx: number, val: string) => {
    const copy = [...modules]
    copy[modIdx].title = val
    setModules(copy)
  }

  const handleUpdateModuleSummary = (modIdx: number, val: string) => {
    const copy = [...modules]
    copy[modIdx].summary = val
    setModules(copy)
  }

  const handleAddLesson = (modIdx: number) => {
    const copy = [...modules]
    copy[modIdx].lessons.push({
      title: `Lesson ${copy[modIdx].lessons.length + 1}: Topic`,
      duration: '20m',
      isPreview: false,
    })
    setModules(copy)
  }

  const handleRemoveLesson = (modIdx: number, lessonIdx: number) => {
    const copy = [...modules]
    copy[modIdx].lessons = copy[modIdx].lessons.filter((_, idx) => idx !== lessonIdx)
    setModules(copy)
  }

  const handleUpdateLesson = (
    modIdx: number,
    lessonIdx: number,
    field: keyof SyllabusLesson,
    val: any
  ) => {
    const copy = [...modules]
    copy[modIdx].lessons[lessonIdx] = {
      ...copy[modIdx].lessons[lessonIdx],
      [field]: val,
    }
    setModules(copy)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      if (!title.trim()) throw new Error('Course title is required')
      if (!slug.trim()) throw new Error('Course slug is required')
      if (!instructor.trim()) throw new Error('Instructor name is required')

      const parsedPrice = parseFloat(price)
      const parsedOriginal = parseFloat(originalPrice)
      if (isNaN(parsedPrice) || parsedPrice < 0) throw new Error('Valid price is required')
      if (isNaN(parsedOriginal) || parsedOriginal < 0) throw new Error('Valid original price is required')

      const coursePayload: Partial<Course> = {
        title: title.trim(),
        slug: slug.trim(),
        category,
        level: level as any,
        duration: duration.trim(),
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
      } else {
        await adminApi.createCourse(coursePayload)
      }

      onSaved()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to save course')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  const totalLessons = modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 font-inter">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
              <GraduationCap size={20} weight="bold" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                {isEditing ? `Edit Course — ${course?.title}` : 'Author New Course'}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                {isEditing
                  ? `Course ID: #${course?.id} • Slug: /${course?.slug}`
                  : 'Define metadata, curriculum modules, streaming lessons, and pricing.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center gap-2.5">
              <WarningCircle size={18} weight="bold" className="shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Core Essentials */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display">
                1. Core Essentials & Classification
              </h3>
              <span className="text-[11px] text-slate-400">Basic catalog metadata</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Course Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={handleTitleChange}
                  placeholder="e.g. Production Full Stack Engineering with Next.js & Node"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Catalog Slug *</label>
                <div className="flex items-center">
                  <span className="text-xs text-slate-400 bg-slate-100 px-2.5 py-2.5 rounded-l-lg border border-r-0 border-slate-200 font-mono">
                    /courses/
                  </span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="fullstack-engineering"
                    className="w-full text-xs px-3 py-2.5 rounded-r-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Primary Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium text-slate-900 cursor-pointer"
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
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium text-slate-900 cursor-pointer"
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Paced Duration *</label>
                <input
                  type="text"
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 8 Weeks (40 Hours)"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing & Commercials */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display">
                2. Commercials & Credentials
              </h3>
              <span className="text-[11px] text-slate-400">Tuition fee and partner certification</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Discounted / Offer Price (INR) *</label>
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
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Original Listing Price (INR) *</label>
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
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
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
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Corporate / Co-Brand Partner</label>
                <input
                  type="text"
                  value={partner}
                  onChange={(e) => setPartner(e.target.value)}
                  placeholder="e.g. AWS Partner Network / Google Cloud"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Instructor & Media */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display">
                3. Faculty & Course Branding
              </h3>
              <span className="text-[11px] text-slate-400">Instructor and catalog imagery</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Lead Instructor *</label>
                <input
                  type="text"
                  required
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  placeholder="e.g. Priya Sharma, Principal Architect"
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Instructor Avatar Image URL</label>
                <input
                  type="url"
                  value={instructorAvatar}
                  onChange={(e) => setInstructorAvatar(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Course Thumbnail URL</label>
                <input
                  type="url"
                  value={thumbnail}
                  onChange={(e) => setThumbnail(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Course Overview & Syllabus Summary</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Comprehensive breakdown of what students will master throughout this curriculum..."
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900 leading-relaxed"
                />
              </div>

              {/* Skills Tags */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-slate-700">
                  Target Skills (Type and press Enter or comma)
                </label>
                <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[42px]">
                  {skills.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md shadow-2xs"
                    >
                      <Tag size={12} className="text-blue-500" />
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(tag)}
                        className="text-slate-400 hover:text-rose-600 transition-colors ml-0.5 cursor-pointer"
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
                    placeholder={skills.length === 0 ? 'e.g. Next.js, Docker, Kubernetes...' : 'Add more...'}
                    className="flex-1 min-w-[120px] text-xs bg-transparent focus:outline-none px-1 text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Curriculum Studio (Modules & Lessons) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display">
                  4. Curriculum Studio & Video Stream Tree
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {modules.length} Module{modules.length !== 1 ? 's' : ''} • {totalLessons} Lesson{totalLessons !== 1 ? 's' : ''} configured
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddModule}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={14} weight="bold" />
                Add Module
              </button>
            </div>

            <div className="space-y-4">
              {modules.map((mod, modIdx) => (
                <div
                  key={modIdx}
                  className="bg-slate-50/70 border border-slate-200/90 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {modIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={mod.title}
                        onChange={(e) => handleUpdateModuleTitle(modIdx, e.target.value)}
                        placeholder={`Module ${modIdx + 1} Title`}
                        className="flex-1 text-xs font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                    onChange={(e) => handleUpdateModuleSummary(modIdx, e.target.value)}
                    placeholder="Short summary of skills acquired in this module..."
                    className="w-full text-[11px] text-slate-600 bg-white border border-slate-200/80 px-2.5 py-1 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />

                  {/* Lessons list */}
                  <div className="space-y-2 pl-4 border-l-2 border-slate-200 pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Module Lessons ({mod.lessons?.length || 0})
                    </span>

                    {mod.lessons.map((lesson, lessonIdx) => (
                      <div
                        key={lessonIdx}
                        className="bg-white border border-slate-200/80 rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center gap-2.5"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <FilmStrip size={14} className="text-slate-400 shrink-0" />
                          <input
                            type="text"
                            value={lesson.title}
                            onChange={(e) =>
                              handleUpdateLesson(modIdx, lessonIdx, 'title', e.target.value)
                            }
                            placeholder="Lesson Title"
                            className="flex-1 text-xs text-slate-800 font-medium focus:outline-none"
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
                              className="w-14 text-[11px] text-slate-700 border border-slate-200 rounded px-1.5 py-0.5 focus:outline-none font-mono"
                            />
                          </div>

                          <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={Boolean(lesson.isPreview)}
                              onChange={(e) =>
                                handleUpdateLesson(modIdx, lessonIdx, 'isPreview', e.target.checked)
                              }
                              className="rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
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
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 pt-1 cursor-pointer"
                    >
                      <Plus size={12} weight="bold" />
                      Add Lesson to Module {modIdx + 1}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: State & Lifecycle */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-display">
                5. Publication & Archival Status
              </h3>
              <span className="text-[11px] text-slate-400">Discoverability governance</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100/60 transition-colors">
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
                    Make this course visible to students on the public store and eligible for new enrollments.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100/60 transition-colors">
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
                    Soft-retire from catalog. Existing enrolled students retain permanent lifetime access, but no new purchases can be made.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 bg-slate-50/70 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3.5 py-2 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <FloppyDisk size={16} weight="bold" />
            {submitting ? 'Saving Course...' : isEditing ? 'Update Course' : 'Create Course'}
          </button>
        </div>
      </div>
    </div>
  )
}
