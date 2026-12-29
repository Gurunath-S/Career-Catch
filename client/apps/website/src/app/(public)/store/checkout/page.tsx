'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, WarningCircle, ShoppingCart, ShieldCheck } from '@phosphor-icons/react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { useStoreCart } from '@/context/StoreCartContext'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { storeApi, formatINR } from '@/services/storeApi'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'
import { showToast } from '@/lib/toast'

export default function StoreCheckoutPage() {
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
    refreshCart,
    clearCart,
    openLoginForCart,
  } = useStoreCart()

  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [shippingAddress, setShippingAddress] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [notes, setNotes] = useState('')
  const [demoAcknowledged, setDemoAcknowledged] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name || '')
      setCustomerEmail((prev) => prev || user.email || '')
    }
  }, [user])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (items.length === 0) {
      setError('Your cart is empty.')
      return
    }
    if (!demoAcknowledged) {
      setError('Please check the box acknowledging this is a demo checkout.')
      return
    }
    if (
      requiresShipping &&
      (!shippingAddress.trim() || !city.trim() || !stateName.trim() || !postalCode.trim())
    ) {
      setError('Please complete your shipping address for physical items.')
      return
    }

    setSubmitting(true)
    try {
      const order = await storeApi.checkoutDemoOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: requiresShipping ? shippingAddress.trim() : undefined,
        city: requiresShipping ? city.trim() : undefined,
        state: requiresShipping ? stateName.trim() : undefined,
        postalCode: requiresShipping ? postalCode.trim() : undefined,
        notes: notes.trim() || undefined,
        demoAcknowledged: true,
        // Always include product IDs + quantities so guest checkout works seamlessly
        // Server re-fetches real prices and stock from PostgreSQL.
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      })

      if (!user) {
        await clearCart()
      } else {
        await refreshCart()
      }

      showToast.success('Demo order placed! No real payment was charged.')
      const qs = `?email=${encodeURIComponent(order.customerEmail)}`
      router.push(`/store/orders/${encodeURIComponent(order.orderNumber)}${qs}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place demo order.')
    } finally {
      setSubmitting(false)
    }
  }

  if (IS_INFO_ONLY_MODE) return null

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 font-['Inter'] py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/store/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0056D2] hover:underline mb-3"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to Cart
          </Link>

          <h1 className="font-['Plus_Jakarta_Sans'] text-2xl sm:text-3xl font-extrabold text-slate-900 mb-5">
            Demo Checkout
          </h1>

          {/* Prominent Demo Disclaimer Banner */}
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 mb-8 flex items-start gap-3">
            <WarningCircle size={22} weight="fill" className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950">
              <p className="font-bold">This is a DEMO Checkout — No real payment is processed</p>
              <p className="text-amber-800 mt-0.5">
                CareerCatch Store is currently running in MVP demonstration mode without a live payment gateway. Submitting this form records a clearly marked demo order in our database and reserves demo inventory, with zero financial charge.
              </p>
            </div>
          </div>

          {authLoading || loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Loading checkout...
            </div>
          ) : !user ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
              <ShieldCheck size={44} weight="duotone" className="mx-auto text-[#0056D2] mb-3" />
              <h2 className="text-lg font-bold text-slate-900 mb-2">Log in to continue checkout</h2>
              <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                Sign in with your CareerCatch account to place your demo order and track it under My Store Orders.
              </p>
              <button
                type="button"
                onClick={openLoginForCart}
                className="inline-flex items-center px-6 py-3 rounded-full bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold cursor-pointer"
              >
                Log In to Checkout
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
              <ShoppingCart size={44} weight="duotone" className="mx-auto text-slate-300 mb-3" />
              <h2 className="text-lg font-bold text-slate-900 mb-2">No items to check out</h2>
              <p className="text-sm text-slate-500 mb-6">
                Add products from the store before proceeding to demo checkout.
              </p>
              <Link
                href="/store"
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-sm font-bold"
              >
                Browse Store
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Form */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <h2 className="font-['Plus_Jakarta_Sans'] text-base font-bold text-slate-900">
                    Contact Details
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={8}
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                      />
                    </div>
                  </div>
                </div>

                {requiresShipping && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                    <h2 className="font-['Plus_Jakarta_Sans'] text-base font-bold text-slate-900">
                      Shipping Address (Required for Physical Items)
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Street Address *
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={shippingAddress}
                          onChange={(e) => setShippingAddress(e.target.value)}
                          placeholder="House/Flat no., Street, Landmark"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Bengaluru"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          State *
                        </label>
                        <input
                          type="text"
                          required
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          placeholder="Karnataka"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Postal Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="560001"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <h2 className="font-['Plus_Jakarta_Sans'] text-base font-bold text-slate-900">
                    Order Notes (Optional)
                  </h2>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any delivery notes or instructions..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0056D2]"
                  />

                  <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={demoAcknowledged}
                      onChange={(e) => setDemoAcknowledged(e.target.checked)}
                      className="mt-0.5 accent-[#0056D2]"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed">
                      I understand this is a <strong>simulated demo order</strong> for the CareerCatch Store MVP. No real payment will be charged or processed.
                    </span>
                  </label>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}
              </div>

              {/* Right Summary */}
              <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sticky top-24 space-y-4">
                <h2 className="font-['Plus_Jakarta_Sans'] text-lg font-extrabold text-slate-900">
                  Items ({itemCount})
                </h2>

                <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <li key={item.productId} className="py-3 flex justify-between gap-3 text-xs sm:text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{item.product.title}</p>
                        <p className="text-xs text-slate-500">
                          Qty {item.quantity} × {formatINR(item.product.price)}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        {formatINR(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span className="font-semibold text-slate-900">
                      {shippingAmount === 0 ? 'Free' : formatINR(shippingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-900">Demo Order Total</span>
                    <span className="text-2xl font-extrabold text-slate-900">
                      {formatINR(totalAmount)}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-700 font-semibold">
                    Amount charged today: ₹0 (Demo Mode)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !demoAcknowledged}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShieldCheck size={18} weight="bold" />
                  <span>{submitting ? 'Placing Demo Order...' : 'Place Demo Order (No Charge)'}</span>
                </button>
              </aside>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
