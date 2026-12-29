'use client'

import Link from 'next/link'
import { Package } from '@phosphor-icons/react'
import type { StoreCategory } from '@careercatch/shared-types'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'

interface StoreSubNavProps {
  categories: StoreCategory[]
  activeCategory?: string
  onSelectCategory?: (slug: string) => void
}

export function StoreSubNav({
  categories,
  activeCategory = 'all',
  onSelectCategory,
}: StoreSubNavProps) {
  const renderItem = (label: string, slug: string, href: string) => {
    const isActive = activeCategory === slug
    const cls = `whitespace-nowrap py-3 text-xs sm:text-[13px] font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
      isActive
        ? 'border-[#0056D2] text-[#0056D2] font-bold'
        : 'border-transparent text-slate-600 hover:text-[#0056D2]'
    }`

    if (onSelectCategory) {
      return (
        <button
          key={slug}
          type="button"
          onClick={() => onSelectCategory(slug)}
          className={cls}
        >
          {label}
        </button>
      )
    }

    return (
      <Link key={slug} href={href} className={cls}>
        {label}
      </Link>
    )
  }

  return (
    <div className="bg-white border-b border-slate-200/90 sticky top-17 z-30 font-['Inter']">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Store categories"
          className="flex items-center justify-start md:justify-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
        >
          {renderItem('Home', 'all', '/store')}
          {categories.map((cat) =>
            renderItem(
              cat.name,
              cat.slug,
              `/store?category=${encodeURIComponent(cat.slug)}`
            )
          )}
          {!IS_INFO_ONLY_MODE && (
            <Link
              href="/store/orders"
              className="whitespace-nowrap py-3 text-xs sm:text-[13px] font-semibold border-b-2 border-transparent text-slate-600 hover:text-[#0056D2] inline-flex items-center gap-1.5 shrink-0"
            >
              <Package size={14} weight="bold" />
              <span>Track Order</span>
            </Link>
          )}
        </nav>
      </div>
    </div>
  )
}
