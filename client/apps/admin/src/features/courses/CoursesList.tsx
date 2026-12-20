import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Course } from '@careercatch/shared-types'
import { adminApi, resolveAdminAssetUrl } from '../../services/adminApi'
import { CourseEditor } from './CourseEditor'
import { showToast } from '../../lib/toast'
import {
  AdminCard,
  StatusBadge,
} from '../../components/ui/AdminPrimitives'
import {
  GraduationCap,
  Plus,
  PencilSimple,
  Trash,
  Eye,
  EyeSlash,
  Archive,
  MagnifyingGlass,
  Clock,
  ArrowsClockwise,
} from '@phosphor-icons/react'

type StatusFilter = 'ALL' | 'LIVE' | 'DRAFT' | 'ARCHIVED'

interface CoursesListProps {
  onHeaderTitleChange?: (title: string | null) => void
}

export function CoursesList({ onHeaderTitleChange }: CoursesListProps) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [editorMode, setEditorMode] = useState<'list' | 'create' | 'edit'>('list')
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)

  const coursesQuery = useQuery({
    queryKey: ['admin', 'courses'],
    queryFn: ({ signal }) => adminApi.listCourses(signal),
  })

  useEffect(() => {
    if (coursesQuery.error) {
      const msg =
        coursesQuery.error instanceof Error ? coursesQuery.error.message : 'Failed to load courses'
      showToast.error(msg)
    }
  }, [coursesQuery.error])

  const courses = coursesQuery.data?.data ?? []
  const loading = coursesQuery.isPending

  const fetchCourses = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
  }

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, targetState }: { id: number; targetState: boolean }) =>
      adminApi.toggleCoursePublish(id, targetState),
    onSuccess: (updated, { targetState }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(
        `Course "${updated.title}" is now ${targetState ? 'published to catalog' : 'moved to draft'}.`
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to toggle publication status'
      showToast.error(msg)
    },
  })

  const archiveMutation = useMutation({
    mutationFn: ({ id, targetArchived }: { id: number; targetArchived: boolean }) =>
      adminApi.archiveCourse(id, targetArchived),
    onSuccess: (updated, { targetArchived }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(
        `Course "${updated.title}" was ${targetArchived
          ? 'archived. Existing students retain lifetime access.'
          : 'unarchived.'
        }`
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update course archive state'
      showToast.error(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (course: Course) => adminApi.deleteCourse(course.id),
    onSuccess: (_data, course) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      showToast.success(`Course "${course.title}" deleted successfully.`)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to delete course.'
      showToast.error(msg)
    },
  })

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
      const matchesSearch =
        !search.trim() ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.instructor.toLowerCase().includes(search.toLowerCase()) ||
        c.category.toLowerCase().includes(search.toLowerCase())

      let matchesStatus = true
      if (statusFilter === 'LIVE') {
        matchesStatus = Boolean(c.isPublished) && !c.isArchived
      } else if (statusFilter === 'DRAFT') {
        matchesStatus = !c.isPublished && !c.isArchived
      } else if (statusFilter === 'ARCHIVED') {
        matchesStatus = Boolean(c.isArchived)
      }

      const matchesCategory = categoryFilter === 'ALL' || c.category === categoryFilter

      return matchesSearch && matchesStatus && matchesCategory
    })
  }, [courses, search, statusFilter, categoryFilter])

  const handleTogglePublish = (course: Course) => {
    togglePublishMutation.mutate({ id: course.id, targetState: !course.isPublished })
  }

  const handleToggleArchive = (course: Course) => {
    archiveMutation.mutate({ id: course.id, targetArchived: !course.isArchived })
  }

  const handleDelete = (course: Course) => {
    const confirmMsg = `Are you sure you want to permanently delete "${course.title}"? This cannot be undone.`
    if (!window.confirm(confirmMsg)) return
    deleteMutation.mutate(course)
  }

  useEffect(() => {
    if (editorMode === 'create') {
      onHeaderTitleChange?.('Author New Course')
    } else if (editorMode === 'edit') {
      onHeaderTitleChange?.(selectedCourse ? `Edit Course — ${selectedCourse.title}` : 'Edit Course')
    } else {
      onHeaderTitleChange?.(null)
    }
    return () => {
      onHeaderTitleChange?.(null)
    }
  }, [editorMode, selectedCourse, onHeaderTitleChange])

  const handleOpenCreate = () => {
    setSelectedCourse(null)
    setEditorMode('create')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleOpenEdit = (course: Course) => {
    setSelectedCourse(course)
    setEditorMode('edit')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCloseEditor = () => {
    setEditorMode('list')
    setSelectedCourse(null)
  }

  if (editorMode !== 'list') {
    return (
      <CourseEditor
        course={selectedCourse}
        onClose={handleCloseEditor}
        onSaved={fetchCourses}
      />
    )
  }

  const statTabs: Array<{ key: StatusFilter; label: string; count: number; dot?: string }> = [
    { key: 'ALL', label: 'All Courses', count: stats.total },
    { key: 'LIVE', label: 'Live / Published', count: stats.live, dot: 'bg-emerald-500' },
    { key: 'DRAFT', label: 'Drafts', count: stats.draft, dot: 'bg-amber-400' },
    { key: 'ARCHIVED', label: 'Archived', count: stats.archived, dot: 'bg-slate-400' },
  ]

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Author courses, structure lesson trees, manage tuition pricing, and control catalog status.
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchCourses}
            className="p-2 text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Catalog"
          >
            <ArrowsClockwise size={16} />
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1677FF] hover:bg-[#0F62E6] px-4 py-2 rounded-xl transition-colors shadow-sm shadow-[#1677FF]/25 cursor-pointer"
          >
            <Plus size={15} weight="bold" />
            <span>Create Course</span>
          </button>
        </div>
      </div>

      {/* Status Filter Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {statTabs.map((tab) => {
          const active = statusFilter === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${active
                ? 'bg-blue-50/70 border-[#1677FF]/40 ring-1 ring-[#1677FF]/20 shadow-2xs'
                : 'bg-white border-slate-200/75 hover:border-slate-300 shadow-[0_1px_3px_rgba(15,23,42,0.03)]'
                }`}
            >
              <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                {tab.dot && <span className={`w-1.5 h-1.5 rounded-full ${tab.dot}`} />}
                {tab.label}
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1.5 block tabular-nums">
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search & Category Bar */}
      <AdminCard bodyClassName="p-3.5">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <MagnifyingGlass
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, instructor, or topic..."
              className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF] font-medium text-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 cursor-pointer w-full sm:w-auto"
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
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategoryFilter('ALL')
                  setStatusFilter('ALL')
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2.5 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </AdminCard>

      {/* Main Course Table */}
      <AdminCard className="overflow-hidden" bodyClassName="p-0">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <ArrowsClockwise size={24} className="animate-spin text-[#1677FF]" />
            <span>Loading course records...</span>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <GraduationCap size={32} className="text-slate-300" />
            <span className="font-semibold text-slate-600">No courses match the active filters</span>
            <p className="text-[11px] text-slate-400">
              Try loosening search keywords or changing the status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-semibold text-slate-400">
                <tr>
                  <th className="py-3.5 px-5">Course Info</th>
                  <th className="py-3.5 px-4">Faculty</th>
                  <th className="py-3.5 px-4">Level & Duration</th>
                  <th className="py-3.5 px-4">Tuition</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((c) => {
                  const isArchived = Boolean(c.isArchived)
                  const isLive = Boolean(c.isPublished) && !isArchived

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              resolveAdminAssetUrl(c.thumbnail) ||
                              'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100'
                            }
                            alt={c.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100'
                            }}
                            className="w-12 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block line-clamp-1">
                              {c.title}
                            </span>
                            <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                  (c.deliveryMode || 'LIVE') === 'LIVE'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {(c.deliveryMode || 'LIVE') === 'LIVE' ? 'Live Cohort' : 'Recorded'}
                              </span>
                              <span className="text-[10px] font-semibold text-[#1677FF] bg-blue-50 px-1.5 py-0.5 rounded">
                                {c.category}
                              </span>
                              {(c.batches?.length || 0) > 0 && (
                                <span className="text-[10px] text-slate-500">
                                  {c.batches?.length} batch{c.batches?.length === 1 ? '' : 'es'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <img
                            src={
                              resolveAdminAssetUrl(c.instructorAvatar) ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'
                            }
                            alt={c.instructor}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'
                            }}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <span className="text-xs text-slate-700 font-medium">{c.instructor}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {c.level}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
                          <Clock size={12} />
                          <span>{c.duration}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 text-xs tabular-nums">
                          ₹{c.price.toLocaleString('en-IN')}
                        </span>
                        {c.originalPrice > c.price && (
                          <span className="text-[10px] text-slate-400 line-through block tabular-nums">
                            ₹{c.originalPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge
                          status={isLive ? 'LIVE' : isArchived ? 'ARCHIVED' : 'DRAFT'}
                        />
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 text-slate-500 hover:text-[#1677FF] hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Course & Syllabus"
                          >
                            <PencilSimple size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTogglePublish(c)}
                            disabled={isArchived}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isArchived
                              ? 'opacity-30 cursor-not-allowed text-slate-300'
                              : isLive
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                            title={
                              isLive ? 'Unpublish Course (move to draft)' : 'Publish Course Live'
                            }
                          >
                            {isLive ? <EyeSlash size={15} /> : <Eye size={15} />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleArchive(c)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isArchived
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                              }`}
                            title={isArchived ? 'Unarchive Course' : 'Archive Course (soft-retire)'}
                          >
                            <Archive size={15} />
                          </button>

                          <button
                            type="button"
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
      </AdminCard>
    </div>
  )
}
