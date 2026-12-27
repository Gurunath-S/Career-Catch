import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, PencilSimple, Trash, X } from '@phosphor-icons/react'
import type { StoreCategory } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import { AdminCard, StatusBadge } from '../../components/ui/AdminPrimitives'
import { showToast } from '../../lib/toast'

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export function StoreCategoriesPanel() {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<StoreCategory | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [isActive, setIsActive] = useState(true)

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'store', 'categories'],
    queryFn: ({ signal }) => adminApi.listStoreCategories(signal),
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'store'] })
  }

  const resetForm = () => {
    setEditing(null)
    setShowForm(false)
    setName('')
    setSlug('')
    setDescription('')
    setSortOrder('0')
    setIsActive(true)
  }

  const openEdit = (cat: StoreCategory) => {
    setEditing(cat)
    setName(cat.name)
    setSlug(cat.slug)
    setDescription(cat.description || '')
    setSortOrder(String(cat.sortOrder ?? 0))
    setIsActive(cat.isActive)
    setShowForm(true)
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      }
      if (editing) {
        return adminApi.updateStoreCategory(editing.id, payload)
      }
      return adminApi.createStoreCategory(payload)
    },
    onSuccess: (saved) => {
      invalidate()
      showToast.success(`Category "${saved.name}" saved.`)
      resetForm()
    },
    onError: (err) => {
      showToast.error(err instanceof Error ? err.message : 'Failed to save category.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (cat: StoreCategory) => adminApi.deleteStoreCategory(cat.id),
    onSuccess: (_d, cat) => {
      invalidate()
      showToast.success(`Deleted category "${cat.name}".`)
    },
    onError: (err) => {
      showToast.error(err instanceof Error ? err.message : 'Failed to delete category.')
    },
  })

  const categories = categoriesQuery.data ?? []

  return (
    <AdminCard
      title="Store Categories"
      subtitle="Organize products across technical books, development kits, AI resources, and more."
      action={
        <button
          type="button"
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Plus size={15} weight="bold" />
          Add Category
        </button>
      }
    >
      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            saveMutation.mutate()
          }}
          className="mb-6 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900">
              {editing ? `Edit Category: ${editing.name}` : 'New Category'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!editing) setSlug(slugify(e.target.value))
              }}
              placeholder="Category Name"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
            <input
              type="text"
              required
              pattern="^[a-z0-9-]+$"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="category-slug"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
            />
            <input
              type="number"
              min="0"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="Sort Order"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </div>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#1677FF]"
              />
              Active on Storefront
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="px-4 py-1.5 rounded-lg bg-[#1677FF] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saveMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      )}

      {categoriesQuery.isPending ? (
        <div className="py-10 text-center text-xs text-slate-500">Loading categories...</div>
      ) : (
        <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 px-3">Slug</th>
                <th className="py-3 px-3">Products</th>
                <th className="py-3 px-3">Order</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900">{cat.name}</p>
                    {cat.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-1">{cat.description}</p>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-600">{cat.slug}</td>
                  <td className="py-3 px-3 font-bold text-slate-800">{cat.productCount ?? 0}</td>
                  <td className="py-3 px-3 text-slate-600">{cat.sortOrder}</td>
                  <td className="py-3 px-3">
                    <StatusBadge
                      status={cat.isActive ? 'ACTIVE' : 'DRAFT'}
                      customLabel={cat.isActive ? 'Active' : 'Hidden'}
                    />
                  </td>
                  <td className="py-3 pl-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="p-1.5 rounded-lg border border-slate-200 text-[#1677FF] hover:bg-blue-50 cursor-pointer"
                        title="Edit category"
                      >
                        <PencilSimple size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete category "${cat.name}"?`)) {
                            deleteMutation.mutate(cat)
                          }
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete category"
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  )
}
