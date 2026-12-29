'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import Link from 'next/link'
import { CheckCircle, WarningCircle, ArrowRight, Package } from '@phosphor-icons/react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { storeApi, formatINR, formatStoreOrderStatus } from '@/services/storeApi'
import type { StoreOrder } from '@careercatch/shared-types'

function OrderConfirmationContent() {
  const router = useRouter()
  const params = useParams<{ orderNumber: string }>()
  const searchParams = useSearchParams()
  const orderNumber = params?.orderNumber
  const queryEmail = searchParams.get('email') || ''

  const [order, setOrder] = useState<StoreOrder | null>(null)
  const [emailInput, setEmailInput] = useState(queryEmail)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [needsEmail, setNeedsEmail] = useState(false)

  const loadOrder = useCallback(async (email?: string) => {
    if (!orderNumber) return
    setLoading(true)
    setError('')
    setNeedsEmail(false)
    try {
      const data = await storeApi.getOrderByNumber(orderNumber, email)
      setOrder(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load order.'
      if (msg.toLowerCase().includes('verify your order email') || msg.toLowerCase().includes('access')) {
        setNeedsEmail(true)
      }
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [orderNumber])

  useEffect(() => {
    if (IS_INFO_ONLY_MODE) {
      router.replace('/store')
      return
    }
    void loadOrder(queryEmail || undefined)
  }, [loadOrder, queryEmail, router])

  if (IS_INFO_ONLY_MODE) return null

  return (
    <main className="min-h-screen bg-slate-50 font-['Inter'] py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Loading order confirmation...
          </div>
        ) : needsEmail && !order ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center">
            <Package size={40} weight="duotone" className="mx-auto text-[#0056D2] mb-3" />
            <h1 className="text-xl font-bold text-slate-900 mb-2">Verify Your Order Email</h1>
            <p className="text-sm text-slate-600 mb-6">
              Enter the email address used for order <strong>{orderNumber}</strong> to view its demo receipt.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void loadOrder(emailInput)
              }}
              className="max-w-sm mx-auto flex flex-col gap-3"
            >
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
              />
              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-sm font-bold cursor-pointer"
              >
                View Order
              </button>
            </form>
          </div>
        ) : error && !order ? (
          <div className="bg-white rounded-3xl border border-rose-200 p-10 text-center">
            <h1 className="text-lg font-bold text-slate-900 mb-2">Order Not Found</h1>
            <p className="text-sm text-slate-600 mb-6">{error}</p>
            <Link
              href="/store"
              className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-sm font-bold"
            >
              Back to Store
            </Link>
          </div>
        ) : order ? (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Top confirmation banner */}
            <div className="bg-linear-to-r from-[#0056D2] to-blue-700 text-white p-6 sm:p-8 text-center">
              <CheckCircle size={48} weight="fill" className="mx-auto text-emerald-300 mb-3" />
              <span className="inline-block px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold uppercase tracking-wide mb-2">
                Demo Order Recorded • No Real Charge
              </span>
              <h1 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl font-extrabold">
                Demo Order Confirmed
              </h1>
              <p className="text-sm text-blue-100 mt-1.5">
                Order Reference: <strong className="font-mono text-white">{order.orderNumber}</strong>
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Demo payment clarification */}
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                <WarningCircle size={18} weight="fill" className="text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Payment Status: DEMO_SIMULATED (₹0 charged).</strong> This confirmation represents a demonstration MVP order and not a real financial transaction.
                </span>
              </div>

              {/* Meta grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
                <div>
                  <p className="text-slate-500 font-medium">Customer</p>
                  <p className="font-bold text-slate-900 mt-0.5">{order.customerName}</p>
                  <p className="text-slate-600">{order.customerEmail}</p>
                  <p className="text-slate-600">{order.customerPhone}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Order Status</p>
                  <p className="font-bold text-[#0056D2] mt-0.5">
                    {formatStoreOrderStatus(order.status)}
                  </p>
                  <p className="text-slate-500 text-xs mt-1">
                    {new Date(order.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>

                {order.shippingAddress && (
                  <div className="sm:col-span-2 pt-3 border-t border-slate-200/70">
                    <p className="text-slate-500 font-medium">Shipping Address</p>
                    <p className="text-slate-800 font-semibold mt-0.5">
                      {order.shippingAddress}, {order.city}, {order.state} - {order.postalCode}
                    </p>
                  </div>
                )}
              </div>

              {/* Items */}
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Items Ordered
                </h2>
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-2xl px-4">
                  {order.items.map((item) => (
                    <li key={item.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">{item.productTitle}</p>
                        <p className="text-xs text-slate-500">
                          {item.productType} • Qty {item.quantity} × {formatINR(item.unitPrice)}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        {formatINR(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Totals */}
              <div className="space-y-2 text-sm border-t border-slate-100 pt-4">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="font-semibold text-slate-900">
                    {order.shippingAmount === 0 ? 'Free' : formatINR(order.shippingAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
                  <span className="font-bold text-slate-900">Demo Order Value</span>
                  <span className="text-xl font-extrabold text-slate-900">
                    {formatINR(order.totalAmount)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/store"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold transition-colors"
                >
                  <span>Continue Shopping</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>
                <Link
                  href="/store/orders"
                  className="inline-flex items-center px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors"
                >
                  View Order History
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  )
}

export default function OrderConfirmationPage() {
  return (
    <>
      <Navbar />
      <Suspense
        fallback={
          <main className="min-h-screen bg-slate-50 flex items-center justify-center">
            <p className="text-sm text-slate-500">Loading order confirmation...</p>
          </main>
        }
      >
        <OrderConfirmationContent />
      </Suspense>
      <Footer />
    </>
  )
}
