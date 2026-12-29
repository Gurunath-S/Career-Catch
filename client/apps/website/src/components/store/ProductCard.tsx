'use client'

import Link from 'next/link'
import { BookOpen, Package, FileText } from '@phosphor-icons/react'
import type { StoreProduct } from '@careercatch/shared-types'
import { resolveWebsiteAssetUrl } from '@/services/api'
import { formatINR } from '@/services/storeApi'
import { useStoreCart } from '@/context/StoreCartContext'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'

interface ProductCardProps {
  product: StoreProduct
}

export function deriveProductBadges(product: StoreProduct): { primary: string; secondary: string } {
  const titleLower = product.title.toLowerCase()
  let primary = product.productType === 'DIGITAL' ? 'eBook / PDF' : 'Paperback'

  const setMatch = product.title.match(/set\s+of\s+(\d+)/i)
  const cardMatch = product.title.match(/(\d+)\s+cards/i)
  const posterMatch = product.title.match(/set\s+of\s+(\d+)\s+posters/i)

  if (setMatch) {
    primary = `Set Of - ${setMatch[1]}`
  } else if (cardMatch) {
    primary = `${cardMatch[1]} Cards`
  } else if (posterMatch) {
    primary = `Set Of - ${posterMatch[1]}`
  } else if (titleLower.includes('hoodie') || titleLower.includes('t-shirt') || titleLower.includes('mug') || titleLower.includes('sticker')) {
    primary = 'Merchandise'
  } else if (titleLower.includes('notebook')) {
    primary = 'Hardcover'
  } else if (titleLower.includes('combo') || titleLower.includes('pack')) {
    primary = 'Combo Pack'
  } else if (titleLower.includes('hardcover')) {
    primary = 'Hardcover'
  }

  const secondary =
    product.productType === 'DIGITAL' ? 'Digital PDF' : 'Edition - 2026'

  return { primary, secondary }
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, syncing } = useStoreCart()
  const imageSrc = resolveWebsiteAssetUrl(product.thumbnailUrl || product.images[0])
  const isOutOfStock = product.stockQuantity <= 0
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0

  const badges = deriveProductBadges(product)

  const handleBuyNow = async () => {
    if (isOutOfStock) return
    await addToCart(product, 1, { goToCheckout: true })
  }

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 hover:border-[#0056D2]/45 hover:shadow-md transition-all duration-200 flex flex-col p-3.5 sm:p-4 font-['Inter']">
      {/* Square White-Framed Product Studio Image */}
      <Link
        href={`/store/${product.slug}`}
        className="relative aspect-square w-full rounded-xl bg-white overflow-hidden flex items-center justify-center p-2 mb-3 border border-slate-100"
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={product.title}
            className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 text-[#0056D2] rounded-lg">
            {product.productType === 'DIGITAL' ? (
              <FileText size={44} weight="duotone" />
            ) : (
              <BookOpen size={44} weight="duotone" />
            )}
          </div>
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold">
              Sold Out
            </span>
          </div>
        )}
      </Link>

      {/* Spec Pills (like Set Of - 3 | Edition - 2026) */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <span className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-700">
          {badges.primary}
        </span>
        <span className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-700">
          {badges.secondary}
        </span>
      </div>

      {/* Product Title */}
      <Link href={`/store/${product.slug}`} className="block mb-1.5 flex-1">
        <h3 className="text-[13px] sm:text-sm font-semibold text-slate-900 group-hover:text-[#0056D2] transition-colors line-clamp-2 leading-snug min-h-[2.45rem]">
          {product.title}
        </h3>
      </Link>

      {/* Subtle Publisher / Availability Line */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-3">
        <span className="truncate inline-flex items-center gap-1">
          <Package size={12} className="text-slate-400 shrink-0" />
          {product.authorOrBrand || product.category?.name || 'CareerCatch Press'}
        </span>
        {product.stockQuantity > 0 && product.stockQuantity <= 5 && (
          <span className="text-amber-700 font-bold shrink-0">Only {product.stockQuantity} left</span>
        )}
      </div>

      {/* Price Block */}
      <div className="mb-3">
        <span className="block text-[10px] text-slate-400 font-medium leading-none mb-1">
          Price
        </span>
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[15px] sm:text-base font-extrabold text-slate-900">
              {formatINR(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-[11px] text-slate-400 line-through">
                {formatINR(product.compareAtPrice)}
              </span>
            )}
          </div>
          {isOutOfStock ? (
            <span className="text-[11px] font-bold text-rose-600 shrink-0">Sold out</span>
          ) : discountPct > 0 ? (
            <span className="text-[11px] font-bold text-[#0056D2] shrink-0">
              {discountPct}% Off
            </span>
          ) : null}
        </div>
      </div>

      {/* Action Row: View Details in info mode, or Add To Cart + Buy Now */}
      {IS_INFO_ONLY_MODE ? (
        <Link
          href={`/store/${product.slug}`}
          className="w-full py-2 px-3 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-[11px] sm:text-xs font-bold transition-colors text-center shadow-xs"
        >
          View Details
        </Link>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isOutOfStock || syncing}
            onClick={() => void addToCart(product, 1)}
            className="py-2 px-2 rounded-full border border-[#0056D2] bg-white hover:bg-blue-50 text-[#0056D2] text-[11px] sm:text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isOutOfStock ? 'Sold Out' : 'Add To Cart'}
          </button>
          <button
            type="button"
            disabled={isOutOfStock || syncing}
            onClick={() => void handleBuyNow()}
            className="py-2 px-2 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-[11px] sm:text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
          >
            Buy Now
          </button>
        </div>
      )}
    </article>
  )
}
