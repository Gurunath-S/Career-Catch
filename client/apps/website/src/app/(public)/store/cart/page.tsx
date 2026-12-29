'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import {
  ArrowLeft,
  ArrowRight,
  FileArrowDown,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { useStoreCart } from '@/context/StoreCartContext'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { resolveWebsiteAssetUrl } from '@/services/api'
import { formatINR } from '@/services/storeApi'

export default function StoreCartPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useStudentAuth()

  useEffect(() => {
    if (IS_INFO_ONLY_MODE) {
      router.replace('/store')
    }
  }, [router])

  const {
    items,
    itemCount,
    subtotal,
    shippingAmount,
    totalAmount,
    requiresShipping,
    loading,
    syncing,
    updateQuantity,
    removeFromCart,
    clearCart,
    openLoginForCart,
  } = useStoreCart()

  if (IS_INFO_ONLY_MODE) return null

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 font-['Inter'] py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <Link
                href="/store"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0056D2] hover:underline mb-2"
              >
                <ArrowLeft size={14} weight="bold" />
                Continue Shopping
              </Link>
              <h1 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl font-extrabold text-slate-900">
                Your Cart {itemCount > 0 ? `(${itemCount})` : ''}
              </h1>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void clearCart()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
              >
                <Trash size={14} />
                Clear Cart
              </button>
            )}
          </div>

          {authLoading || loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Loading your cart...
            </div>
          ) : !user ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
              <ShoppingCart size={48} weight="duotone" className="mx-auto text-[#0056D2]/60 mb-4" />
              <h2 className="text-lg font-bold text-slate-900 mb-2">Log in to view your cart</h2>
              <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                Sign in to your CareerCatch student account to save books and study materials to your cart and place demo orders.
              </p>
              <button
                type="button"
                onClick={openLoginForCart}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Log In to Continue
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
              <ShoppingCart size={48} weight="duotone" className="mx-auto text-slate-300 mb-4" />
              <h2 className="text-lg font-bold text-slate-900 mb-2">Your cart is empty</h2>
              <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                Explore our technical books, starter kits, AI notebooks, and career prep materials.
              </p>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold transition-colors"
              >
                <span>Browse Store</span>
                <ArrowRight size={16} weight="bold" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Items list */}
              <div className="lg:col-span-8 space-y-4">
                {items.map((item) => {
                  const img = resolveWebsiteAssetUrl(
                    item.product.thumbnailUrl || item.product.images[0]
                  )
                  return (
                    <div
                      key={item.productId}
                      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
                    >
                      <Link
                        href={`/store/${item.product.slug}`}
                        className="w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center"
                      >
                        {img ? (
                          <img
                            src={img}
                            alt={item.product.title}
                            className="w-full h-full object-cover"
                          />
                        ) : item.product.productType === 'DIGITAL' ? (
                          <FileArrowDown size={28} className="text-[#0056D2]" />
                        ) : (
                          <Package size={28} className="text-[#0056D2]" />
                        )}
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {item.product.productType}
                          </span>
                          <span className="text-[11px] font-semibold text-[#0056D2] truncate">
                            {item.product.category?.name}
                          </span>
                        </div>
                        <Link href={`/store/${item.product.slug}`}>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 hover:text-[#0056D2] transition-colors line-clamp-1">
                            {item.product.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Unit price: {formatINR(item.product.price)}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatINR(item.lineTotal)}
                        </span>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
                            <button
                              type="button"
                              disabled={syncing}
                              onClick={() => void updateQuantity(item.productId, item.quantity - 1)}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={13} weight="bold" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={syncing || item.quantity >= item.product.stockQuantity}
                              onClick={() => void updateQuantity(item.productId, item.quantity + 1)}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus size={13} weight="bold" />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={syncing}
                            onClick={() => void removeFromCart(item.productId)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Sticky Order Summary */}
              <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 sticky top-24 shadow-2xs space-y-4">
                <h2 className="font-['Plus_Jakarta_Sans'] text-lg font-extrabold text-slate-900">
                  Order Summary
                </h2>

                <div className="space-y-2.5 text-sm border-b border-slate-100 pb-4">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal ({itemCount} item{itemCount === 1 ? '' : 's'})</span>
                    <span className="font-semibold text-slate-900">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span className="font-semibold text-slate-900">
                      {shippingAmount === 0 ? 'Free' : formatINR(shippingAmount)}
                    </span>
                  </div>
                  {requiresShipping && shippingAmount > 0 && (
                    <p className="text-[11px] text-slate-500">
                      Add {formatINR(999 - subtotal)} more for free shipping.
                    </p>
                  )}
                </div>

                <div className="flex justify-between items-baseline">
                  <span className="text-base font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-extrabold text-slate-900">
                    {formatINR(totalAmount)}
                  </span>
                </div>

                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-900">
                  <WarningCircle size={16} weight="bold" className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    <strong>Demo Checkout Only:</strong> No live payment gateway is connected. Placing an order creates a clearly marked demo order without charging you.
                  </span>
                </div>

                <Link
                  href="/store/checkout"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold shadow-xs transition-colors"
                >
                  <span>Proceed to Demo Checkout</span>
                  <ArrowRight size={16} weight="bold" />
                </Link>
              </aside>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
