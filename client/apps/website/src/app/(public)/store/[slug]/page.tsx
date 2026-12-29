'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  BookOpen,
  CaretDown,
  CaretLeft,
  CaretRight,
  CheckCircle,
  FileText,
  Minus,
  Plus,
  ShareNetwork,
  ShieldCheck,
  ArrowsClockwise,
  Truck,
} from '@phosphor-icons/react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { StoreSubNav } from '@/components/store/StoreSubNav'
import { ProductCard, deriveProductBadges } from '@/components/store/ProductCard'
import { StoreSupportStrip } from '@/components/store/StoreSupportStrip'
import { storeApi, formatINR } from '@/services/storeApi'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import { resolveWebsiteAssetUrl } from '@/services/api'
import { useStoreCart } from '@/context/StoreCartContext'
import { showToast } from '@/lib/toast'
import type { StoreCategory, StoreProduct } from '@careercatch/shared-types'

const STORE_FAQS = [
  {
    q: 'How long does it take for my printed books or materials to be delivered?',
    a: 'For physical books, flashcard decks, notebooks, and merchandise, orders typically dispatch within 2 business days and arrive within 4–7 business days across India. Digital PDFs/eBooks are tagged for instant delivery once live payments are enabled.',
  },
  {
    q: 'Is this a real purchase or a demo checkout?',
    a: 'CareerCatch Store is currently running in Demo Checkout MVP mode. Placing an order records a clearly marked demo order without charging any real money.',
  },
  {
    q: 'Are there any video courses included in Store products?',
    a: 'No. CareerCatch Store strictly sells books, question banks, workbooks, printed cheat sheets, revision flashcards, notebooks, and merchandise. Live and recorded courses live separately under Programs.',
  },
  {
    q: 'How do I request a cancellation or exchange for a damaged book?',
    a: 'Contact hello@careercatch.in with your order reference number. Cancelled orders automatically restore inventory, and damaged printed books are eligible for replacement support.',
  },
]

function getEstimatedDeliveryRange(): string {
  const start = new Date()
  start.setDate(start.getDate() + 4)
  const end = new Date()
  end.setDate(end.getDate() + 7)
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: '2-digit' })
  return `${fmt(start)} and ${fmt(end)}`
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug
  const { addToCart, syncing } = useStoreCart()

  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [product, setProduct] = useState<StoreProduct | null>(null)
  const [related, setRelated] = useState<StoreProduct[]>([])
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openAccordion, setOpenAccordion] = useState<string>('description')
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  useEffect(() => {
    storeApi.getCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    if (!slug) return
    let active = true
    setLoading(true)
    setError('')
    storeApi
      .getProduct(slug)
      .then((res) => {
        if (!active) return
        setProduct(res.product)
        setRelated(res.related)
        setActiveImageIdx(0)
        setQuantity(1)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Product not found')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const gallery = product
    ? [
        ...(product.thumbnailUrl ? [product.thumbnailUrl] : []),
        ...(product.images || []),
      ].filter((url, idx, arr) => Boolean(url) && arr.indexOf(url) === idx)
    : []

  const activeImage = gallery[activeImageIdx] || ''
  const isOutOfStock = !product || product.stockQuantity <= 0
  const discountPct =
    product?.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0

  const handleShare = async () => {
    if (typeof window === 'undefined') return
    try {
      await navigator.clipboard.writeText(window.location.href)
      showToast.success('Product link copied to clipboard!')
    } catch {
      showToast.info('Share link ready in your address bar.')
    }
  }

  const handleBuyNow = async () => {
    if (!product || isOutOfStock) return
    await addToCart(product, quantity, { goToCheckout: true })
  }

  const badges = product ? deriveProductBadges(product) : null

  return (
    <>
      <Navbar />
      <StoreSubNav
        categories={categories}
        activeCategory={product?.category?.slug || 'all'}
      />

      <main className="min-h-screen bg-white font-['Inter']">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Breadcrumbs */}
          <nav className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 mb-6">
            <Link href="/store" className="hover:text-[#0056D2] font-medium">
              Home
            </Link>
            <span>/</span>
            {product?.category && (
              <>
                <Link
                  href={`/store?category=${encodeURIComponent(product.category.slug)}`}
                  className="hover:text-[#0056D2] font-medium"
                >
                  {product.category.name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-slate-800 font-semibold truncate max-w-85">
              {product?.title || 'Product'}
            </span>
          </nav>

          {loading && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse pb-12">
              <div className="lg:col-span-6 aspect-square bg-slate-100 rounded-2xl" />
              <div className="lg:col-span-6 space-y-4">
                <div className="h-5 w-40 bg-slate-200 rounded" />
                <div className="h-9 w-full bg-slate-200 rounded" />
                <div className="h-10 w-44 bg-slate-200 rounded" />
                <div className="h-12 w-full bg-slate-100 rounded-full" />
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-3xl border border-slate-200 p-12 text-center my-6">
              <h1 className="text-xl font-bold text-slate-900 mb-2">Product Not Found</h1>
              <p className="text-sm text-slate-500 mb-6">{error}</p>
              <Link
                href="/store"
                className="inline-flex items-center px-6 py-2.5 rounded-full bg-[#0056D2] text-white text-sm font-bold"
              >
                Back to Store
              </Link>
            </div>
          )}

          {!loading && product && badges && (
            <>
              {/* ─── 2-COLUMN PRODUCT HERO ──────────────────────────────── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left: White-Framed Gallery + Thumbnail Carousel */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="relative aspect-square w-full rounded-2xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center p-4 sm:p-6">
                    {activeImage ? (
                      <img
                        src={resolveWebsiteAssetUrl(activeImage)}
                        alt={product.title}
                        className="w-full h-full object-contain"
                      />
                    ) : product.productType === 'DIGITAL' ? (
                      <FileText size={72} weight="duotone" className="text-[#0056D2]" />
                    ) : (
                      <BookOpen size={72} weight="duotone" className="text-[#0056D2]" />
                    )}

                    {gallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous image"
                          onClick={() =>
                            setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm text-slate-700 hover:text-[#0056D2] flex items-center justify-center cursor-pointer"
                        >
                          <CaretLeft size={16} weight="bold" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next image"
                          onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm text-slate-700 hover:text-[#0056D2] flex items-center justify-center cursor-pointer"
                        >
                          <CaretRight size={16} weight="bold" />
                        </button>
                      </>
                    )}
                  </div>

                  {gallery.length > 1 && (
                    <div className="flex items-center gap-3 overflow-x-auto pb-1">
                      {gallery.map((url, idx) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => setActiveImageIdx(idx)}
                          className={`w-20 h-20 rounded-xl border-2 p-1.5 bg-white shrink-0 cursor-pointer transition-all ${
                            idx === activeImageIdx
                              ? 'border-[#0056D2] ring-2 ring-[#0056D2]/15'
                              : 'border-slate-200 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={resolveWebsiteAssetUrl(url)}
                            alt={`${product.title} preview ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Details, Dual Pill CTAs & Accordions */}
                <div className="lg:col-span-6 space-y-5">
                  {/* Spec Badges + Share */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                        {badges.primary}
                      </span>
                      <span className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                        {badges.secondary}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                          isOutOfStock
                            ? 'bg-rose-50 text-rose-700'
                            : product.stockQuantity <= 5
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isOutOfStock
                          ? 'Sold Out'
                          : product.stockQuantity <= 5
                          ? `Only ${product.stockQuantity} left`
                          : 'In Stock'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleShare()}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0056D2] cursor-pointer shrink-0"
                    >
                      <ShareNetwork size={15} weight="bold" />
                      Share
                    </button>
                  </div>

                  {/* Title */}
                  <h1 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-[28px] font-extrabold text-slate-900 leading-snug tracking-tight">
                    {product.title}
                  </h1>

                  {/* Price Row */}
                  <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-3xl font-extrabold text-slate-900">
                        {formatINR(product.price)}
                      </span>
                      {product.compareAtPrice && product.compareAtPrice > product.price && (
                        <span className="text-base text-slate-400 line-through">
                          {formatINR(product.compareAtPrice)}
                        </span>
                      )}
                    </div>
                    {discountPct > 0 && (
                      <span className="text-base font-extrabold text-[#0056D2]">
                        {discountPct}% Off
                      </span>
                    )}
                  </div>

                  {/* Tax + Delivery estimate */}
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p>Tax included. Shipping calculated at checkout (free over ₹999 for physical items).</p>
                    <p className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <Truck size={15} className="text-[#0056D2] shrink-0" weight="bold" />
                      {product.productType === 'PHYSICAL' ? (
                        <span>
                          Estimated delivery between <strong>{getEstimatedDeliveryRange()}</strong>
                        </span>
                      ) : (
                        <span>
                          <strong>Digital Edition (PDF/eBook)</strong> — Demo MVP order confirmation only
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Quantity + Dual Pill Buttons (or Enquiry Info in info-only mode) */}
                  {IS_INFO_ONLY_MODE ? (
                    <div className="space-y-3 pt-1">
                      <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700 leading-relaxed">
                        <strong className="text-[#0056D2] block mb-0.5">Product Showcase Mode</strong>
                        Browse full specifications, pricing, and availability here. Contact our team to request this study material or book set.
                      </div>
                      <Link
                        href="/#enquiry"
                        className="w-full py-3.5 px-5 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-extrabold shadow-sm transition-colors text-center block"
                      >
                        Enquire About This Item
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-600">Qty:</span>
                        <div className="inline-flex items-center border border-slate-300 rounded-full bg-white">
                          <button
                            type="button"
                            disabled={quantity <= 1 || isOutOfStock}
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            className="p-2 text-slate-600 hover:text-[#0056D2] disabled:opacity-40 cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={14} weight="bold" />
                          </button>
                          <span className="px-3 text-xs font-bold text-slate-900 min-w-8 text-center">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isOutOfStock || quantity >= product.stockQuantity}
                            onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                            className="p-2 text-slate-600 hover:text-[#0056D2] disabled:opacity-40 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus size={14} weight="bold" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          disabled={isOutOfStock || syncing}
                          onClick={() => void addToCart(product, quantity)}
                          className="py-3.5 px-5 rounded-full border-2 border-[#0056D2] bg-white hover:bg-blue-50 text-[#0056D2] text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-45"
                        >
                          {isOutOfStock ? 'Sold Out' : 'Add To Cart'}
                        </button>
                        <button
                          type="button"
                          disabled={isOutOfStock || syncing}
                          onClick={() => void handleBuyNow()}
                          className="py-3.5 px-5 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-extrabold shadow-sm transition-colors cursor-pointer disabled:opacity-45"
                        >
                          Buy It Now
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Collapsible Accordions (matching reference) */}
                  <div className="border-t border-slate-200 divide-y divide-slate-200 pt-1">
                    {/* Product Description */}
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenAccordion((v) => (v === 'description' ? '' : 'description'))
                        }
                        className="w-full py-3.5 flex items-center justify-between text-left text-sm font-bold text-slate-900 cursor-pointer"
                      >
                        <span>Product Description</span>
                        <CaretDown
                          size={15}
                          weight="bold"
                          className={`text-slate-500 transition-transform ${
                            openAccordion === 'description' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openAccordion === 'description' && (
                        <div className="pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                          {product.description}
                        </div>
                      )}
                    </div>

                    {/* Book / Material Structure */}
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenAccordion((v) => (v === 'structure' ? '' : 'structure'))
                        }
                        className="w-full py-3.5 flex items-center justify-between text-left text-sm font-bold text-slate-900 cursor-pointer"
                      >
                        <span>Book &amp; Material Structure</span>
                        <CaretDown
                          size={15}
                          weight="bold"
                          className={`text-slate-500 transition-transform ${
                            openAccordion === 'structure' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openAccordion === 'structure' && (
                        <ul className="pb-4 space-y-2 text-xs sm:text-sm text-slate-700">
                          {product.highlights.map((h, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle
                                size={16}
                                weight="fill"
                                className="text-[#0056D2] shrink-0 mt-0.5"
                              />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Other Information */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setOpenAccordion((v) => (v === 'other' ? '' : 'other'))}
                        className="w-full py-3.5 flex items-center justify-between text-left text-sm font-bold text-slate-900 cursor-pointer"
                      >
                        <span>Other Information</span>
                        <CaretDown
                          size={15}
                          weight="bold"
                          className={`text-slate-500 transition-transform ${
                            openAccordion === 'other' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openAccordion === 'other' && (
                        <div className="pb-4 text-xs text-slate-600 space-y-1.5">
                          <p>
                            <strong>Publisher / Brand:</strong>{' '}
                            {product.authorOrBrand || 'CareerCatch Press'}
                          </p>
                          <p>
                            <strong>SKU:</strong> {product.sku || '—'}
                          </p>
                          <p>
                            <strong>Format:</strong>{' '}
                            {product.productType === 'DIGITAL'
                              ? 'Digital PDF / eBook (No video or course)'
                              : 'Physical Printed Material'}
                          </p>
                          <p>
                            <strong>Stock Available:</strong> {product.stockQuantity} unit(s)
                          </p>
                          <p className="text-amber-700 font-semibold pt-1">
                            Demo Checkout Mode: No real payment is processed on this MVP store.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3-Icon Trust Strip */}
                  <div className="grid grid-cols-3 gap-3 pt-4 text-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <ShieldCheck size={28} weight="duotone" className="text-[#0056D2]" />
                      <span className="text-[11px] font-semibold text-slate-700 leading-tight">
                        Demo Checkout
                        <br />
                        Zero Charge
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <ArrowsClockwise size={28} weight="duotone" className="text-[#0056D2]" />
                      <span className="text-[11px] font-semibold text-slate-700 leading-tight">
                        Easy Returns
                        <br />
                        &amp; Support
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <Truck size={28} weight="duotone" className="text-[#0056D2]" />
                      <span className="text-[11px] font-semibold text-slate-700 leading-tight">
                        Free Shipping
                        <br />
                        Over ₹999
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ─── FREQUENTLY ASKED QUESTIONS ─────────────────────────── */}
              <section className="max-w-4xl mx-auto py-16 sm:py-20">
                <h2 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-slate-900 text-center mb-8">
                  Frequently Asked Questions
                </h2>
                <div className="space-y-3">
                  {STORE_FAQS.map((faq, idx) => {
                    const isOpen = openFaqIdx === idx
                    return (
                      <div
                        key={faq.q}
                        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-xs sm:text-sm font-semibold text-slate-900 cursor-pointer"
                        >
                          <span>{faq.q}</span>
                          <CaretDown
                            size={15}
                            weight="bold"
                            className={`text-slate-400 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180 text-[#0056D2]' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* ─── SIMILAR PRODUCTS ───────────────────────────────────── */}
              {related.length > 0 && (
                <section className="pb-16">
                  <div className="text-center mb-8">
                    <h2 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-slate-900 inline-block relative">
                      <span>Similar products you may like</span>
                      <span
                        aria-hidden="true"
                        className="block h-0.75 w-36 bg-[#0056D2] rounded-full ml-auto mt-1.5"
                      />
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {related.map((item) => (
                      <ProductCard key={item.id} product={item} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <StoreSupportStrip />
      </main>
      <Footer />
    </>
  )
}
