'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import { ArrowLeft, ArrowRight, Package, ShoppingBag } from '@phosphor-icons/react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { storeApi, formatINR, formatStoreOrderStatus } from '@/services/storeApi'
import type { StoreOrder } from '@careercatch/shared-types'

export default function MyStoreOrdersPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useStudentAuth()
  const [orders, setOrders] = useState<StoreOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (IS_INFO_ONLY_MODE) {
      router.replace('/store')
      return
    }
    if (authLoading) return
    if (!user) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    storeApi
      .getMyOrders()
      .then((res) => {
        if (active) setOrders(res)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load orders')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user, authLoading, router])

  if (IS_INFO_ONLY_MODE) return null

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 font-['Inter'] py-8 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/store"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0056D2] hover:underline mb-3"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to Store
          </Link>
          <h1 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">
            My Store Orders
          </h1>

          {authLoading || loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Loading your orders...
            </div>
          ) : !user ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
              <ShoppingBag size={44} weight="duotone" className="mx-auto text-slate-300 mb-3" />
              <h2 className="text-lg font-bold text-slate-900 mb-2">Sign in to view your orders</h2>
              <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                Log in with your student account to view all CareerCatch Store demo orders tied to your email.
              </p>
              <Link
                href="/student/login?redirect=/store/orders"
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-sm font-bold"
              >
                Sign In
              </Link>
            </div>
          ) : error ? (
            <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center text-sm text-rose-700">
              {error}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
              <Package size={44} weight="duotone" className="mx-auto text-slate-300 mb-3" />
              <h2 className="text-lg font-bold text-slate-900 mb-2">No store orders yet</h2>
              <p className="text-sm text-slate-500 mb-6">
                Once you place a demo order in the CareerCatch Store, it will show up here.
              </p>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-sm font-bold"
              >
                Explore Store
                <ArrowRight size={15} weight="bold" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/store/orders/${encodeURIComponent(order.orderNumber)}`}
                  className="block bg-white rounded-2xl border border-slate-200 hover:border-[#0056D2]/50 hover:shadow-md transition-all p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">{order.orderNumber}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {order.isDemoOrder && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase">
                          Demo Order
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#0056D2] text-[11px] font-bold">
                        {formatStoreOrderStatus(order.status)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs sm:text-sm">
                    <span className="text-slate-600">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) •{' '}
                      {order.items.map((i) => i.productTitle).join(', ')}
                    </span>
                    <span className="font-extrabold text-slate-900 shrink-0">
                      {formatINR(order.totalAmount)} (Demo)
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
