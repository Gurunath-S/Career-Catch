'use client'

import React, { Suspense, useEffect, useState, useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  MagnifyingGlass,
  Storefront,
  ArrowClockwise,
  X,
  ArrowRight,
  CaretLeft,
  CaretRight,
} from '@phosphor-icons/react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { StoreSubNav } from '@/components/store/StoreSubNav'
import { ProductCard } from '@/components/store/ProductCard'
import { StoreSupportStrip } from '@/components/store/StoreSupportStrip'
import { storeApi, type StorePaginationMeta } from '@/services/storeApi'
import type { StoreCategory, StoreProduct } from '@careercatch/shared-types'

interface HeroSlide {
  badge: string
  title: string
  subtitle: string
  ctaLabel: string
  ctaHref: string
  images: string[]
  bgClass: string
}

const HERO_SLIDES: HeroSlide[] = [
  {
    badge: '2026 Printed & eBook Editions',
    title: 'Master Engineering With Real Books & Question Banks',
    subtitle:
      'Hardcover system design handbooks, chapter-wise interview question banks, and pocket revision decks — strictly books & study material, no videos.',
    ctaLabel: 'Shop Technical Books',
    ctaHref: '/store?category=technical-books',
    images: [
      '/images/store/system-design-book-set.jpg',
      '/images/store/interview-question-bank.jpg',
    ],
    bgClass: 'from-[#0B1F4B] via-[#0056D2] to-[#1D4ED8]',
  },
  {
    badge: 'Revision Combos & Desk Gear',
    title: 'Study Faster With Flashcards, Notebooks & Posters',
    subtitle:
      '120-card DSA revision decks, laminated SQL desk charts, dot-grid engineering notebooks, and official CareerCatch apparel.',
    ctaLabel: 'Explore Materials',
    ctaHref: '/store?category=revision-materials',
    images: [
      '/images/store/dsa-flashcards.jpg',
      '/images/store/study-notebook-set.jpg',
    ],
    bgClass: 'from-[#0F172A] via-[#1E3A8A] to-[#0056D2]',
  },
]

function SectionHeading({ title, accentWidth = 'w-24' }: { title: string; accentWidth?: string }) {
  return (
    <div className="text-center mb-7 sm:mb-8">
      <h2 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight inline-block relative">
        <span>{title}</span>
        <span
          aria-hidden="true"
          className={`block h-[3px] ${accentWidth} bg-[#0056D2] rounded-full mx-auto mt-1.5`}
        />
      </h2>
    </div>
  )
}

function StoreCatalogContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const initialCategory = searchParams.get('category') || 'all'
  const initialSearch = searchParams.get('search') || ''
  const initialType = (searchParams.get('type') || 'ALL').toUpperCase() as
    | 'ALL'
    | 'DIGITAL'
    | 'PHYSICAL'
  const initialSort = (searchParams.get('sort') || 'featured') as
    | 'featured'
    | 'newest'
    | 'price_asc'
    | 'price_desc'

  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [products, setProducts] = useState<StoreProduct[]>([])
  const [allShowcaseProducts, setAllShowcaseProducts] = useState<StoreProduct[]>([])
  const [meta, setMeta] = useState<StorePaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  })

  const [category, setCategory] = useState(initialCategory)
  const [searchInput, setSearchInput] = useState(initialSearch)
  const [appliedSearch, setAppliedSearch] = useState(initialSearch)
  const [productType, setProductType] = useState<'ALL' | 'DIGITAL' | 'PHYSICAL'>(initialType)
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price_asc' | 'price_desc'>(
    initialSort
  )
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [slideIdx, setSlideIdx] = useState(0)

  const isFilteredMode =
    category !== 'all' || Boolean(appliedSearch) || productType !== 'ALL' || sortBy !== 'featured'

  // Sync URL params on direct navigation between category links
  useEffect(() => {
    setCategory(searchParams.get('category') || 'all')
    const s = searchParams.get('search') || ''
    setSearchInput(s)
    setAppliedSearch(s)
    setProductType(((searchParams.get('type') || 'ALL').toUpperCase()) as 'ALL' | 'DIGITAL' | 'PHYSICAL')
    setSortBy((searchParams.get('sort') || 'featured') as 'featured' | 'newest' | 'price_asc' | 'price_desc')
    setPage(1)
  }, [searchParams])

  useEffect(() => {
    storeApi.getCategories().then(setCategories).catch(() => {})
  }, [])

  // Auto-advance hero banner subtly every 7s when on home storefront
  useEffect(() => {
    if (isFilteredMode) return
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 7000)
    return () => clearInterval(timer)
  }, [isFilteredMode])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (!isFilteredMode) {
        const res = await storeApi.getProducts({ limit: 50, sortBy: 'featured' })
        setAllShowcaseProducts(res.data)
        setProducts(res.data)
        setMeta(res.meta)
      } else {
        const res = await storeApi.getProducts({
          category,
          search: appliedSearch,
          productType,
          sortBy,
          page,
          limit: 12,
        })
        setProducts(res.data)
        setMeta(res.meta)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load store items right now.')
    } finally {
      setLoading(false)
    }
  }, [isFilteredMode, category, appliedSearch, productType, sortBy, page])

  useEffect(() => {
    void fetchProducts()
  }, [fetchProducts])

  const pushFilters = (next: {
    category?: string
    search?: string
    type?: 'ALL' | 'DIGITAL' | 'PHYSICAL'
    sort?: 'featured' | 'newest' | 'price_asc' | 'price_desc'
  }) => {
    const c = next.category ?? category
    const s = next.search ?? appliedSearch
    const t = next.type ?? productType
    const so = next.sort ?? sortBy
    const qs = new URLSearchParams()
    if (c && c !== 'all') qs.set('category', c)
    if (s.trim()) qs.set('search', s.trim())
    if (t !== 'ALL') qs.set('type', t)
    if (so !== 'featured') qs.set('sort', so)
    router.push(qs.toString() ? `/store?${qs.toString()}` : '/store', { scroll: false })
  }

  const handleResetFilters = () => {
    setSearchInput('')
    router.push('/store', { scroll: false })
  }

  // Group storefront shelves matching the clean bookstore reference layout
  const shelves = useMemo(() => {
    const bySlug = (slug: string) =>
      allShowcaseProducts.filter((p) => p.category?.slug === slug)

    const latest = [...allShowcaseProducts]
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
      .slice(0, 4)

    const rows = [
      { title: 'Latest Release', slug: 'all', items: latest, accent: 'w-24' },
      {
        title: 'Best Selling Technical Books',
        slug: 'technical-books',
        items: bySlug('technical-books').slice(0, 4),
        accent: 'w-32',
      },
      {
        title: 'Interview & Question Banks',
        slug: 'question-banks',
        items: bySlug('question-banks').slice(0, 4),
        accent: 'w-32',
      },
      {
        title: 'Data Science & AI Books',
        slug: 'data-science-ai',
        items: bySlug('data-science-ai').slice(0, 4),
        accent: 'w-28',
      },
      {
        title: 'Cloud & DevOps Handbooks',
        slug: 'cloud-devops',
        items: bySlug('cloud-devops').slice(0, 4),
        accent: 'w-28',
      },
      {
        title: 'Revision Cards & Study Materials',
        slug: 'revision-materials',
        items: bySlug('revision-materials').slice(0, 4),
        accent: 'w-32',
      },
      {
        title: 'CareerCatch Merchandise',
        slug: 'merchandise',
        items: bySlug('merchandise').slice(0, 4),
        accent: 'w-28',
      },
    ]

    return rows.filter((row) => row.items.length > 0)
  }, [allShowcaseProducts])

  const activeCategoryObj = categories.find((c) => c.slug === category)
  const currentSlide = HERO_SLIDES[slideIdx]

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-['Inter'] flex flex-col">
      {/* Category Sub-Navigation Bar */}
      <StoreSubNav
        categories={categories}
        activeCategory={category}
        onSelectCategory={(slug) => pushFilters({ category: slug })}
      />

      <main className="flex-1">
        {/* ─── HOME BOOKSTORE VIEW (No active filter) ──────────────────── */}
        {!isFilteredMode && (
          <>
            {/* Wide Promotional Banner Carousel */}
            <section className={`relative bg-gradient-to-r ${currentSlide.bgClass} text-white overflow-hidden`}>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6 space-y-4 text-center lg:text-left">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold tracking-wide">
                      {currentSlide.badge}
                    </span>
                    <h1 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                      {currentSlide.title}
                    </h1>
                    <p className="text-xs sm:text-sm text-blue-100 leading-relaxed max-w-xl mx-auto lg:mx-0">
                      {currentSlide.subtitle}
                    </p>
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => pushFilters({ category: currentSlide.ctaHref.split('=')[1] })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#0056D2] hover:bg-blue-50 text-xs sm:text-sm font-extrabold shadow-sm transition-colors cursor-pointer"
                      >
                        <span>{currentSlide.ctaLabel}</span>
                        <ArrowRight size={15} weight="bold" />
                      </button>
                      <Link
                        href="/store/orders"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/30 text-white text-xs sm:text-sm font-bold transition-colors"
                      >
                        Track Demo Order
                      </Link>
                    </div>
                  </div>

                  {/* Clean Studio Product Showcase on Right */}
                  <div className="lg:col-span-6 flex items-center justify-center gap-4">
                    {currentSlide.images.map((src, i) => (
                      <div
                        key={src}
                        className={`bg-white rounded-2xl p-3 shadow-2xl border border-white/40 transition-transform duration-300 ${
                          i === 0 ? 'w-40 sm:w-56 -rotate-2' : 'w-36 sm:w-48 rotate-2 translate-y-2'
                        }`}
                      >
                        <img
                          src={src}
                          alt="Featured CareerCatch book"
                          className="w-full aspect-square object-contain rounded-xl"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Carousel Controls */}
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() => setSlideIdx((p) => (p - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer"
              >
                <CaretLeft size={18} weight="bold" />
              </button>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setSlideIdx((p) => (p + 1) % HERO_SLIDES.length)}
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer"
              >
                <CaretRight size={18} weight="bold" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {HERO_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Banner ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/45'
                    }`}
                  />
                ))}
              </div>
            </section>

            {/* Dark Announcement Strip (just like reference) */}
            <div className="bg-[#0F172A] text-white py-2.5 overflow-hidden border-y border-slate-800">
              <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[11px] font-bold tracking-wider uppercase text-slate-200">
                <span>Books &amp; Study Material Only — Zero Courses or Videos</span>
                <span className="text-blue-400">•</span>
                <span>Free Shipping on Printed Orders ₹999+</span>
                <span className="text-blue-400">•</span>
                <span className="text-amber-300">Demo Checkout MVP — ₹0 Real Charge</span>
              </div>
            </div>

            {/* Compact Search Strip */}
            <div className="max-w-3xl mx-auto px-4 pt-8 pb-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  pushFilters({ search: searchInput })
                }}
                className="relative"
              >
                <MagnifyingGlass
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search curated books, question banks, flashcards, notebooks, merch..."
                  className="w-full pl-11 pr-24 py-3 rounded-full border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#0056D2]/20 focus:border-[#0056D2]"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-5 py-2 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-xs font-bold cursor-pointer"
                >
                  Search
                </button>
              </form>
            </div>

            {/* Curated Horizontal Shelves */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-14">
              {loading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse"
                    >
                      <div className="aspect-square bg-slate-100 rounded-xl mb-3" />
                      <div className="h-3 w-28 bg-slate-200 rounded mb-2" />
                      <div className="h-4 w-full bg-slate-200 rounded mb-4" />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-8 bg-slate-100 rounded-full" />
                        <div className="h-8 bg-slate-200 rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loading && error && (
                <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
                  <p className="text-sm font-bold text-rose-700 mb-2">Failed to load store</p>
                  <p className="text-xs text-slate-600 mb-4">{error}</p>
                  <button
                    type="button"
                    onClick={() => void fetchProducts()}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0056D2] text-white text-xs font-bold cursor-pointer"
                  >
                    <ArrowClockwise size={14} weight="bold" />
                    Retry
                  </button>
                </div>
              )}

              {!loading &&
                !error &&
                shelves.map((shelf) => (
                  <section key={shelf.title}>
                    <SectionHeading title={shelf.title} accentWidth={shelf.accent} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {shelf.items.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                    {shelf.slug !== 'all' &&
                      allShowcaseProducts.filter((p) => p.category?.slug === shelf.slug).length > 4 && (
                        <div className="text-center mt-6">
                          <button
                            type="button"
                            onClick={() => pushFilters({ category: shelf.slug })}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full border border-slate-300 bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-xs font-bold text-slate-700 cursor-pointer transition-colors"
                          >
                            View All in {shelf.title}
                            <ArrowRight size={13} weight="bold" />
                          </button>
                        </div>
                      )}
                  </section>
                ))}
            </div>
          </>
        )}

        {/* ─── FILTERED CATEGORY / SEARCH VIEW ─────────────────────────── */}
        {isFilteredMode && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-7 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-slate-900">
                    {activeCategoryObj ? activeCategoryObj.name : 'Search Results'}
                  </h1>
                  {activeCategoryObj?.description && (
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {activeCategoryObj.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline cursor-pointer self-start sm:self-auto"
                >
                  <X size={13} weight="bold" />
                  Clear All Filters
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    pushFilters({ search: searchInput })
                  }}
                  className="relative flex-1"
                >
                  <MagnifyingGlass
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search books, question banks, flashcards, merch..."
                    className="w-full pl-10 pr-24 py-2.5 rounded-full border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-full bg-[#0056D2] text-white text-xs font-bold cursor-pointer"
                  >
                    Search
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={productType}
                    onChange={(e) =>
                      pushFilters({ type: e.target.value as 'ALL' | 'DIGITAL' | 'PHYSICAL' })
                    }
                    className="px-3.5 py-2.5 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                  >
                    <option value="ALL">All Formats</option>
                    <option value="PHYSICAL">Printed &amp; Physical</option>
                    <option value="DIGITAL">Digital PDFs / eBooks</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) =>
                      pushFilters({
                        sort: e.target.value as 'featured' | 'newest' | 'price_asc' | 'price_desc',
                      })
                    }
                    className="px-3.5 py-2.5 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="newest">Sort: Newest</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                  </select>
                </div>
              </div>
            </div>

            {!loading && !error && (
              <p className="text-xs font-semibold text-slate-500 mb-4">
                Showing {products.length} of {meta.total} item{meta.total === 1 ? '' : 's'}
                {appliedSearch ? ` for "${appliedSearch}"` : ''}
              </p>
            )}

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse"
                  >
                    <div className="aspect-square bg-slate-100 rounded-xl mb-3" />
                    <div className="h-4 w-full bg-slate-200 rounded mb-2" />
                    <div className="h-8 bg-slate-100 rounded-full mt-4" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
                <p className="text-sm font-bold text-rose-700 mb-3">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchProducts()}
                  className="px-5 py-2 rounded-full bg-[#0056D2] text-white text-xs font-bold cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Storefront size={44} weight="duotone" className="mx-auto text-slate-300 mb-3" />
                <h2 className="text-lg font-bold text-slate-900 mb-1">No matching items found</h2>
                <p className="text-sm text-slate-500 mb-5">
                  Try another search keyword or switch to a different category.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-full bg-[#0056D2] text-white text-xs font-bold cursor-pointer"
                >
                  Browse All Books &amp; Material
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {meta.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-10">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <span className="text-xs font-semibold text-slate-600">
                      Page {meta.page} of {meta.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= meta.totalPages}
                      onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                      className="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      <StoreSupportStrip />
    </div>
  )
}

export default function StorePage() {
  return (
    <>
      <Navbar />
      <Suspense
        fallback={
          <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
            <p className="text-sm font-semibold text-slate-500">Loading CareerCatch Store...</p>
          </main>
        }
      >
        <StoreCatalogContent />
      </Suspense>
      <Footer />
    </>
  )
}
