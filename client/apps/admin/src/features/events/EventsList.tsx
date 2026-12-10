import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '../../services/adminApi'
import { Event } from '@careercatch/shared-types'
import { EventFormModal } from './EventFormModal'
import { showToast } from '../../lib/toast'
import { AdminCard, StatusBadge } from '../../components/ui/AdminPrimitives'
import {
  Plus,
  PencilSimple,
  Trash,
  CheckCircle,
  XCircle,
  CalendarBlank,
  Users,
  MapPin,
  MagnifyingGlass,
} from '@phosphor-icons/react'

export function EventsList() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: ({ signal }) => adminApi.listEvents(signal),
  })

  useEffect(() => {
    if (eventsQuery.error) {
      const msg =
        eventsQuery.error instanceof Error ? eventsQuery.error.message : 'Failed to load events'
      showToast.error(msg)
    }
  }, [eventsQuery.error])

  const events = eventsQuery.data ?? []
  const loading = eventsQuery.isPending

  const fetchEvents = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'events'] })
  }

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, targetState }: { id: string; targetState: boolean }) =>
      adminApi.togglePublish(id, targetState),
    onSuccess: (updated, { targetState }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] })
      showToast.success(
        `Event "${updated.title}" ${targetState ? 'published' : 'unpublished'}.`
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update event status'
      showToast.error(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] })
      showToast.success('Event deleted successfully.')
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to delete event'
      showToast.error(msg)
    },
  })

  const handleTogglePublish = (event: Event) => {
    togglePublishMutation.mutate({ id: event.id, targetState: !event.isPublished })
  }

  const handleDelete = (id: string) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return
    deleteMutation.mutate(id)
  }

  const handleEdit = (event: Event) => {
    setSelectedEvent(event)
    setModalOpen(true)
  }

  const handleCreate = () => {
    setSelectedEvent(null)
    setModalOpen(true)
  }

  const filteredEvents = events.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.speakerName.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Create, publish, and manage tech masterclasses, webinars, and attendee capacity.
        </p>

        <button
          type="button"
          onClick={handleCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-semibold transition-all shadow-sm shadow-[#1677FF]/25 cursor-pointer"
        >
          <Plus size={15} weight="bold" />
          <span>New Workshop / Event</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <AdminCard bodyClassName="p-3.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full max-w-md">
            <MagnifyingGlass
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or speaker..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 focus:border-[#1677FF]"
            />
          </div>

          <div className="text-xs font-semibold text-slate-400">
            Showing {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
          </div>
        </div>
      </AdminCard>

      {/* Events List */}
      <AdminCard className="overflow-hidden" bodyClassName="p-0">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading events...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">No events found.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredEvents.map((evt) => (
              <div
                key={evt.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <StatusBadge status={evt.isPublished ? 'PUBLISHED' : 'DRAFT'} />
                    <span className="text-xs text-slate-500">
                      Speaker:{' '}
                      <span className="font-semibold text-slate-900">
                        {evt.speakerName} ({evt.speakerCompany})
                      </span>
                    </span>
                  </div>

                  <h3 className="text-[15px] font-bold text-slate-900 leading-snug">{evt.title}</h3>

                  <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                    <span className="flex items-center gap-1.5">
                      <CalendarBlank size={14} className="text-[#1677FF]" />
                      {new Date(evt.eventDate).toLocaleDateString()} · {evt.duration}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin size={14} className="text-[#1677FF]" />
                      {evt.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users size={14} className="text-[#1677FF]" />
                      {evt.registeredCount} / {evt.capacity || 250} registered
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(evt)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border ${evt.isPublished
                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100/80 border-amber-200/70'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 border-emerald-200/70'
                      }`}
                  >
                    {evt.isPublished ? (
                      <>
                        <XCircle size={15} />
                        <span>Unpublish</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle size={15} />
                        <span>Publish</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(evt)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#1677FF] hover:bg-blue-50 transition-colors cursor-pointer"
                    title="Edit Event"
                  >
                    <PencilSimple size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(evt.id)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete Event"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <EventFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={fetchEvents}
        initialEvent={selectedEvent}
      />
    </div>
  )
}
