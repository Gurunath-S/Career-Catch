'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from '@phosphor-icons/react'
import type { StoreProduct } from '@careercatch/shared-types'
import { storeApi } from '@/services/storeApi'
import { ProductCard } from '@/components/store/ProductCard'

export default function StoreShowcase() {
  const [products, setProducts] = useState<StoreProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    storeApi
      .getProducts({ featured: true, limit: 4 })
      .then((res) => {
        if (active) setProducts(res.data)
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (error || (!loading && products.length === 0)) {
    return null
  }

  return (
    <section className="py-16 sm:py-20 bg-slate-50/70 border-y border-slate-200/70 font-['Inter']">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight inline-block relative">
            <span>CareerCatch Books &amp; Study Material</span>
            <span
              aria-hidden="true"
              className="block h-1 w-28 bg-[#0056D2] rounded-full mx-auto mt-2"
            />
          </h2>
          <p className="text-sm text-slate-600 mt-3 max-w-xl mx-auto">
            Printed handbooks, interview question banks, revision flashcards, and desk essentials — no courses or videos, just crisp study materials.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse"
              >
                <div className="aspect-square bg-slate-100 rounded-xl mb-3" />
                <div className="h-3 w-28 bg-slate-200 rounded mb-2" />
                <div className="h-4 w-full bg-slate-200 rounded mb-1.5" />
                <div className="h-4 w-3/4 bg-slate-100 rounded mb-4" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-8 bg-slate-100 rounded-full" />
                  <div className="h-8 bg-slate-200 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="text-center mt-8">
          <Link
            href="/store"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white border border-[#0056D2] text-[#0056D2] hover:bg-blue-50 text-xs sm:text-sm font-bold transition-colors"
          >
            <span>Explore All Books &amp; Materials</span>
            <ArrowRight size={15} weight="bold" />
          </Link>
        </div>
      </div>
    </section>
  )
}
