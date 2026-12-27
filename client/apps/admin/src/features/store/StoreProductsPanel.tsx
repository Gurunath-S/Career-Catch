import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  MagnifyingGlass,
  PencilSimple,
  Trash,
  Eye,
  EyeSlash,
  Package,
} from '@phosphor-icons/react'
import type { StoreProduct } from '@careercatch/shared-types'
import { adminApi, resolveAdminAssetUrl } from '../../services/adminApi'
import { AdminCard, StatusBadge } from '../../components/ui/AdminPrimitives'
import { StoreProductModal } from './StoreProductModal'
import { showToast } from '../../lib/toast'

export function StoreProductsPanel() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StoreProduct | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'store', 'categories'],
    queryFn: ({ signal }) => adminApi.listStoreCategories(signal),
  })

  const productsQuery = useQuery({
    queryKey: ['admin', 'store', 'products', { search, categoryId, status }],
    queryFn: ({ signal }) =>
      adminApi.listStoreProducts({ search, categoryId, status, limit: 100 }, signal),
  })

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'store'] })
  }

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, target }: { id: number; target: boolean }) =>
      adminApi.toggleStoreProductPublish(id, target),
    onSuccess: (updated, { target }) => {
      invalidateAll()
      showToast.success(`"${updated.title}" is now ${target ? 'published' : 'unpublished'}.`)
    },
    onError: (err) => {
      showToast.error(err instanceof Error ? err.message : 'Failed to toggle publish status.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (product: StoreProduct) => adminApi.deleteStoreProduct(product.id),
    onSuccess: (_data, product) => {
      invalidateAll()
      showToast.success(`Deleted "${product.title}".`)
    },
    onError: (err) => {
      showToast.error(err instanceof Error ? err.message : 'Failed to delete product.')
    },
  })

  const products = productsQuery.data?.data ?? []
  const categories = categoriesQuery.data ?? []

  return (
    <>
      <AdminCard
        title="Store Products"
        subtitle="Manage catalog items, pricing, stock levels, images, and publication state."
        action={
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Plus size={15} weight="bold" />
            Add Product
          </button>
        }
      >
        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, SKU, or brand..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#1677FF]"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="LOW_STOCK">Low Stock (≤ 5)</option>
          </select>
        </div>

        {/* Table */}
        {productsQuery.isPending ? (
          <div className="py-12 text-center text-xs text-slate-500">Loading store products...</div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center">
            <Package size={36} weight="duotone" className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">No products found</p>
            <p className="text-xs text-slate-400 mt-1">Adjust your filters or add a new product.</p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Format</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Stock</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {products.map((prod) => {
                  const thumb = resolveAdminAssetUrl(prod.thumbnailUrl || prod.images[0])
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                            {thumb ? (
                              <img src={thumb} alt={prod.title} className="w-full h-full object-cover" />
                            ) : (
                              <Package size={16} className="text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[220px]">
                              {prod.title}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {prod.sku || prod.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{prod.category?.name || '—'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {prod.productType}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        ₹{Math.round(prod.price).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-bold ${
                            prod.stockQuantity <= 0
                              ? 'text-rose-600'
                              : prod.stockQuantity <= 5
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                          }`}
                        >
                          {prod.stockQuantity}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={prod.isPublished ? 'PUBLISHED' : 'DRAFT'} />
                      </td>
                      <td className="py-3 pl-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title={prod.isPublished ? 'Unpublish' : 'Publish'}
                            onClick={() =>
                              togglePublishMutation.mutate({
                                id: prod.id,
                                target: !prod.isPublished,
                              })
                            }
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            {prod.isPublished ? <EyeSlash size={15} /> : <Eye size={15} />}
                          </button>
                          <button
                            type="button"
                            title="Edit product"
                            onClick={() => {
                              setEditing(prod)
                              setModalOpen(true)
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 text-[#1677FF] hover:bg-blue-50 cursor-pointer"
                          >
                            <PencilSimple size={15} />
                          </button>
                          <button
                            type="button"
                            title="Delete product"
                            onClick={() => {
                              if (window.confirm(`Delete "${prod.title}"?`)) {
                                deleteMutation.mutate(prod)
                              }
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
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

      {modalOpen && (
        <StoreProductModal
          product={editing}
          categories={categories}
          onClose={() => {
            setModalOpen(false)
            setEditing(null)
          }}
          onSaved={() => {
            setModalOpen(false)
            setEditing(null)
            invalidateAll()
          }}
        />
      )}
    </>
  )
}
