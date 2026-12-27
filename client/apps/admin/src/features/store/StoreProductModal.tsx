import { useState, useEffect } from 'react'
import { X, Plus, Trash } from '@phosphor-icons/react'
import type { StoreCategory, StoreProduct, StoreProductType } from '@careercatch/shared-types'
import { adminApi, resolveAdminAssetUrl } from '../../services/adminApi'
import { showToast } from '../../lib/toast'

interface StoreProductModalProps {
  product: StoreProduct | null
  categories: StoreCategory[]
  onClose: () => void
  onSaved: () => void
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export function StoreProductModal({
  product,
  categories,
  onClose,
  onSaved,
}: StoreProductModalProps) {
  const isEdit = Boolean(product)

  const [title, setTitle] = useState(product?.title || '')
  const [slug, setSlug] = useState(product?.slug || '')
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || '')
  const [description, setDescription] = useState(product?.description || '')
  const [categoryId, setCategoryId] = useState<number>(
    product?.categoryId || categories[0]?.id || 0
  )
  const [sku, setSku] = useState(product?.sku || '')
  const [productType, setProductType] = useState<StoreProductType>(
    product?.productType || 'DIGITAL'
  )
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice !== null && product?.compareAtPrice !== undefined
      ? String(product.compareAtPrice)
      : ''
  )
  const [stockQuantity, setStockQuantity] = useState(
    product ? String(product.stockQuantity) : '10'
  )
  const [authorOrBrand, setAuthorOrBrand] = useState(product?.authorOrBrand || '')
  const [thumbnailUrl, setThumbnailUrl] = useState(product?.thumbnailUrl || '')
  const [images, setImages] = useState<string[]>(product?.images || [])
  const [newImageUrl, setNewImageUrl] = useState('')
  const [highlightsText, setHighlightsText] = useState((product?.highlights || []).join('\n'))
  const [isPublished, setIsPublished] = useState(product?.isPublished ?? true)
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit && title && !product) {
      setSlug(slugify(title))
    }
  }, [title, isEdit, product])

  const handleAddImage = () => {
    const trimmed = newImageUrl.trim()
    if (!trimmed) return
    if (!/^(https?:\/\/|\/)/.test(trimmed)) {
      showToast.error('Image URL must start with https://, http://, or /')
      return
    }
    if (!images.includes(trimmed)) {
      setImages((prev) => [...prev, trimmed])
      if (!thumbnailUrl) setThumbnailUrl(trimmed)
    }
    setNewImageUrl('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!categoryId) {
      showToast.error('Please select a category (create one first if none exist).')
      return
    }

    const numericPrice = Number(price)
    const numericStock = Number(stockQuantity)
    const numericCompare = compareAtPrice.trim() ? Number(compareAtPrice) : null

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      showToast.error('Price must be a valid non-negative number.')
      return
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      showToast.error('Stock quantity must be a non-negative integer.')
      return
    }

    const highlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const mergedImages = thumbnailUrl.trim()
      ? Array.from(new Set([thumbnailUrl.trim(), ...images]))
      : images

    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      shortDescription: shortDescription.trim() || null,
      description: description.trim(),
      categoryId,
      sku: sku.trim() || null,
      productType,
      price: numericPrice,
      compareAtPrice: numericCompare,
      stockQuantity: numericStock,
      images: mergedImages,
      thumbnailUrl: thumbnailUrl.trim() || mergedImages[0] || null,
      highlights,
      authorOrBrand: authorOrBrand.trim() || null,
      isPublished,
      isFeatured,
    }

    setSaving(true)
    try {
      if (isEdit && product) {
        await adminApi.updateStoreProduct(product.id, payload)
        showToast.success(`Updated "${payload.title}".`)
      } else {
        await adminApi.createStoreProduct(payload)
        showToast.success(`Created "${payload.title}".`)
      }
      onSaved()
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Failed to save product.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <h2 className="text-base font-bold text-slate-900">
            {isEdit ? 'Edit Store Product' : 'Add Store Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Product Title *</label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="e.g. Modern System Design Handbook"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Slug *</label>
              <input
                type="text"
                required
                pattern="^[a-z0-9-]+$"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                placeholder="modern-system-design-handbook"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Format *</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value as StoreProductType)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="DIGITAL">Digital Resource</option>
                <option value="PHYSICAL">Physical Product</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                placeholder="CC-TB-001"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Price (INR) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="899"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Compare-at Price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="1299"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Stock Quantity *</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Author / Brand</label>
              <input
                type="text"
                value={authorOrBrand}
                onChange={(e) => setAuthorOrBrand(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="CareerCatch Press"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Short Description</label>
              <input
                type="text"
                maxLength={280}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="One-line summary shown on product cards"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Description *</label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="Detailed description of what learners receive..."
              />
            </div>

            {/* Thumbnail & Image Gallery Management */}
            <div className="sm:col-span-2 space-y-2.5">
              <label className="block text-xs font-bold text-slate-700">Primary Thumbnail URL</label>
              <input
                type="text"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="/images/courses/fullstack-web.jpg or https://..."
              />

              <label className="block text-xs font-bold text-slate-700 pt-1">Gallery Images</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  placeholder="Add image URL (/images/... or https://...)"
                />
                <button
                  type="button"
                  onClick={handleAddImage}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus size={14} weight="bold" />
                  Add
                </button>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {images.map((url) => (
                    <div
                      key={url}
                      className="relative group rounded-xl border border-slate-200 overflow-hidden bg-slate-50 aspect-[16/10]"
                    >
                      <img
                        src={resolveAdminAssetUrl(url)}
                        alt="Product preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((item) => item !== url))}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-white/90 text-rose-600 shadow-sm cursor-pointer"
                        aria-label="Remove image"
                      >
                        <Trash size={13} weight="bold" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Highlights (one bullet per line)
              </label>
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="420 pages with diagrams&#10;Includes downloadable PDF"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[#1677FF]"
                />
                Published in Storefront
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#1677FF]"
                />
                Featured Product
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#0F62E6] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
