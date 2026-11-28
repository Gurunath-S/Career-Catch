import { useState, useEffect, useMemo } from 'react'
import { Course } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import { CourseEditor } from './CourseEditor'
import {
  GraduationCap,
  Plus,
  PencilSimple,
  Trash,
  Eye,
  EyeSlash,
  Archive,
  MagnifyingGlass,
  CheckCircle,
  CurrencyInr,
  Clock,
  WarningCircle,
  ArrowsClockwise,
  Users,
} from '@phosphor-icons/react'

type StatusFilter = 'ALL' | 'LIVE' | 'DRAFT' | 'ARCHIVED'

export function CoursesList() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [editorOpen, setEditorOpen] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchCourses = async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const res = await adminApi.listCourses()
      setCourses(res.data)
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load courses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCourses()
  }, [])

  const categories = useMemo(() => {
    const set = new Set<string>()
    courses.forEach((c) => {
      if (c.category) set.add(c.category)
    })
    return Array.from(set).sort()
  }, [courses])

  const stats = useMemo(() => {
    const total = courses.length
    const live = courses.filter((c) => c.isPublished && !c.isArchived).length
    const draft = courses.filter((c) => !c.isPublished && !c.isArchived).length
    const archived = courses.filter((c) => c.isArchived).length
    return { total, live, draft, archived }
  }, [courses])

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      // Search
      const matchesSearch =
        !search.trim() ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.instructor.toLowerCase().includes(search.toLowerCase()) ||
        c.category.toLowerCase().includes(search.toLowerCase())

      // Status
      let matchesStatus = true
      if (statusFilter === 'LIVE') {
        matchesStatus = Boolean(c.isPublished) && !c.isArchived
      } else if (statusFilter === 'DRAFT') {
        matchesStatus = !c.isPublished && !c.isArchived
      } else if (statusFilter === 'ARCHIVED') {
        matchesStatus = Boolean(c.isArchived)
      }

      // Category
      let matchesCategory = true
      if (categoryFilter !== 'ALL') {
        matchesCategory = c.category === categoryFilter
      }

      return matchesSearch && matchesStatus && matchesCategory
    })
  }, [courses, search, statusFilter, categoryFilter])

  const handleTogglePublish = async (course: Course) => {
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const targetState = !course.isPublished
      const updated = await adminApi.toggleCoursePublish(course.id, targetState)
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)))
      setSuccessMessage(
        `Course "${course.title}" is now ${targetState ? 'published to catalog' : 'moved to draft'}.`
      )
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to toggle publication status')
    }
  }

  const handleToggleArchive = async (course: Course) => {
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const targetArchived = !course.isArchived
      const updated = await adminApi.archiveCourse(course.id, targetArchived)
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)))
      setSuccessMessage(
        `Course "${course.title}" was ${targetArchived ? 'archived. Existing students retain lifetime access.' : 'unarchived.'}`
      )
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update course archive state')
    }
  }

  const handleDelete = async (course: Course) => {
    setErrorMessage(null)
    setSuccessMessage(null)

    const confirmMsg = `Are you sure you want to permanently delete "${course.title}"? This cannot be undone.`
    if (!window.confirm(confirmMsg)) return

    try {
      await adminApi.deleteCourse(course.id)
      setCourses((prev) => prev.filter((c) => c.id !== course.id))
      setSuccessMessage(`Course "${course.title}" deleted successfully.`)
    } catch (err: any) {
      // Conflict alert (e.g. course has enrollments or learning paths)
      setErrorMessage(err.message || 'Failed to delete course.')
    }
  }

  const handleOpenCreate = () => {
    setSelectedCourse(null)
    setEditorOpen(true)
  }

  const handleOpenEdit = (course: Course) => {
    setSelectedCourse(course)
    setEditorOpen(true)
  }

  return (
    <div className="space-y-6 w-full min-w-0 font-inter">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 font-display">Course Catalog & Curriculum Studio</h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
              Phase 2 Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Author courses, structure video lesson trees, manage tuition pricing, and control soft-retire archival.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchCourses}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Catalog"
          >
            <ArrowsClockwise size={16} />
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <Plus size={16} weight="bold" />
            Create Course
          </button>
        </div>
      </div>

      {/* Operational Alerts */}
      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="bold" className="shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-800 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} weight="bold" className="shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Operational Status Metric Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            All Courses
          </span>
          <span className="text-xl font-bold text-slate-900 mt-1 block font-display">
            {stats.total}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('LIVE')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'LIVE'
              ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live / Published
          </span>
          <span className="text-xl font-bold text-emerald-900 mt-1 block font-display">
            {stats.live}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('DRAFT')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'DRAFT'
              ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">
            Drafts in Authoring
          </span>
          <span className="text-xl font-bold text-amber-900 mt-1 block font-display">
            {stats.draft}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('ARCHIVED')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            statusFilter === 'ARCHIVED'
              ? 'bg-slate-100 border-slate-300 ring-1 ring-slate-400/30'
              : 'bg-white border-slate-200/80 hover:bg-slate-50'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
            Archived (Lifetime Access)
          </span>
          <span className="text-xl font-bold text-slate-800 mt-1 block font-display">
            {stats.archived}
          </span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <MagnifyingGlass size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, instructor, or topic..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer w-full sm:w-auto"
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {(search || categoryFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearch('')
                setCategoryFilter('ALL')
                setStatusFilter('ALL')
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-2 rounded transition-colors whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Course Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-blue-600" />
            <span>Loading course records...</span>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <GraduationCap size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No courses match the active filters</span>
            <p className="text-[11px] text-slate-400">Try loosening search keywords or changing the status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Course Info</th>
                  <th className="py-3 px-4">Faculty</th>
                  <th className="py-3 px-4">Level & Duration</th>
                  <th className="py-3 px-4">Tuition</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((c) => {
                  const isArchived = Boolean(c.isArchived)
                  const isLive = Boolean(c.isPublished) && !isArchived
                  const isDraft = !c.isPublished && !isArchived

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Course Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={c.thumbnail || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100'}
                            alt={c.title}
                            className="w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block line-clamp-1">
                              {c.title}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                {c.category}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                /{c.slug}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Faculty */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <img
                            src={
                              c.instructorAvatar ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'
                            }
                            alt={c.instructor}
                            className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <span className="text-xs text-slate-700 font-medium">
                            {c.instructor}
                          </span>
                        </div>
                      </td>

                      {/* Level & Duration */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              c.level === 'BEGINNER' || c.level === 'Beginner'
                                ? 'bg-emerald-50 text-emerald-700'
                                : c.level === 'INTERMEDIATE' || c.level === 'Intermediate'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-purple-50 text-purple-700'
                            }`}
                          >
                            {c.level}
                          </span>
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
                            <Clock size={12} />
                            <span>{c.duration}</span>
                          </div>
                        </div>
                      </td>

                      {/* Tuition */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-bold text-slate-900 text-xs">
                            ₹{c.price.toLocaleString('en-IN')}
                          </span>
                          {c.originalPrice > c.price && (
                            <span className="text-[10px] text-slate-400 line-through block">
                              ₹{c.originalPrice.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {isLive ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Live
                          </span>
                        ) : isArchived ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                            <Archive size={12} />
                            Archived
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Draft
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Course & Syllabus"
                          >
                            <PencilSimple size={15} />
                          </button>

                          {/* Toggle Publish (Disabled if Archived) */}
                          <button
                            onClick={() => handleTogglePublish(c)}
                            disabled={isArchived}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isArchived
                                ? 'opacity-30 cursor-not-allowed text-slate-300'
                                : isLive
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={isLive ? 'Unpublish Course (move to draft)' : 'Publish Course Live'}
                          >
                            {isLive ? <EyeSlash size={15} /> : <Eye size={15} />}
                          </button>

                          {/* Toggle Archive */}
                          <button
                            onClick={() => handleToggleArchive(c)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isArchived
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                            }`}
                            title={isArchived ? 'Unarchive Course' : 'Archive Course (soft-retire)'}
                          >
                            <Archive size={15} />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(c)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Course Permanently"
                          >
                            <Trash size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Integrated Course & Curriculum Editor Modal */}
      <CourseEditor
        course={selectedCourse}
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSaved={fetchCourses}
      />
    </div>
  )
}
