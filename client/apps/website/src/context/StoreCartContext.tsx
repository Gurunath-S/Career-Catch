'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import type { StoreProduct, StoreCartSummary } from '@careercatch/shared-types'
import { useStudentAuth } from './StudentAuthContext'
import { storeApi } from '@/services/storeApi'
import { AuthModal } from '@/components/modals/AuthModal'
import { showToast } from '@/lib/toast'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'

interface AddToCartOptions {
  goToCheckout?: boolean
}

interface PendingCartAction {
  product: StoreProduct
  quantity: number
  goToCheckout?: boolean
}

interface StoreCartContextValue extends StoreCartSummary {
  loading: boolean
  syncing: boolean
  addToCart: (
    product: StoreProduct,
    quantity?: number,
    options?: AddToCartOptions
  ) => Promise<boolean>
  updateQuantity: (productId: number, quantity: number) => Promise<void>
  removeFromCart: (productId: number) => Promise<void>
  clearCart: () => Promise<void>
  refreshCart: () => Promise<void>
  openLoginForCart: () => void
}

const StoreCartContext = createContext<StoreCartContextValue | undefined>(undefined)

const EMPTY_CART: StoreCartSummary = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  shippingAmount: 0,
  taxAmount: 0,
  totalAmount: 0,
  requiresShipping: false,
}

export function StoreCartProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { user, loading: authLoading } = useStudentAuth()
  const [cart, setCart] = useState<StoreCartSummary>(EMPTY_CART)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)

  const pendingActionRef = useRef<PendingCartAction | null>(null)
  const userRef = useRef(user)
  useEffect(() => {
    userRef.current = user
  }, [user])

  const refreshCart = useCallback(async () => {
    if (IS_INFO_ONLY_MODE) {
      setCart(EMPTY_CART)
      setLoading(false)
      return
    }
    if (authLoading) return
    if (!user) {
      setCart(EMPTY_CART)
      setLoading(false)
      return
    }

    try {
      const serverCart = await storeApi.getCart()
      setCart(serverCart)
    } catch {
      // Keep current cart state on transient failure
    } finally {
      setLoading(false)
    }
  }, [user, authLoading])

  // Load authenticated student's cart and execute any pending add-to-cart action right after sign-in
  useEffect(() => {
    if (IS_INFO_ONLY_MODE) {
      setCart(EMPTY_CART)
      setLoading(false)
      return
    }
    if (authLoading) return

    if (!user) {
      setCart(EMPTY_CART)
      setLoading(false)
      return
    }

    const syncAfterLogin = async () => {
      setLoading(true)
      try {
        const pending = pendingActionRef.current
        if (pending) {
          pendingActionRef.current = null
          try {
            const updated = await storeApi.addCartItem(pending.product.id, pending.quantity)
            setCart(updated)
            showToast.success(`Added "${pending.product.title}" to cart.`)
            if (pending.goToCheckout) {
              router.push('/store/checkout')
            }
          } catch (err) {
            showToast.error(
              err instanceof Error ? err.message : 'Could not add item to cart.'
            )
            const fallbackCart = await storeApi.getCart().catch(() => EMPTY_CART)
            setCart(fallbackCart)
          }
          return
        }

        const serverCart = await storeApi.getCart()
        setCart(serverCart)
      } catch {
        setCart(EMPTY_CART)
      } finally {
        setLoading(false)
      }
    }

    void syncAfterLogin()
  }, [user, authLoading, router])

  // If the user dismisses the login modal without signing in, clear the stale pending item
  useEffect(() => {
    if (authModalOpen || user) return
    const timer = setTimeout(() => {
      if (!userRef.current) {
        pendingActionRef.current = null
      }
    }, 1000)
    return () => clearTimeout(timer)
  }, [authModalOpen, user])

  const openLoginForCart = useCallback(() => {
    setAuthModalOpen(true)
  }, [])

  const addToCart = useCallback(
    async (
      product: StoreProduct,
      quantity = 1,
      options?: AddToCartOptions
    ): Promise<boolean> => {
      if (product.stockQuantity <= 0) {
        showToast.error(`"${product.title}" is currently out of stock.`)
        return false
      }

      if (!user) {
        pendingActionRef.current = {
          product,
          quantity,
          goToCheckout: options?.goToCheckout,
        }
        showToast.info('Please log in to add items to your cart.')
        setAuthModalOpen(true)
        return false
      }

      setSyncing(true)
      try {
        const updated = await storeApi.addCartItem(product.id, quantity)
        setCart(updated)
        showToast.success(`Added "${product.title}" to cart.`)
        if (options?.goToCheckout) {
          router.push('/store/checkout')
        }
        return true
      } catch (err) {
        showToast.error(err instanceof Error ? err.message : 'Could not add item to cart.')
        return false
      } finally {
        setSyncing(false)
      }
    },
    [user, router]
  )

  const updateQuantity = useCallback(
    async (productId: number, quantity: number) => {
      if (!user) {
        setAuthModalOpen(true)
        return
      }
      setSyncing(true)
      try {
        const updated = await storeApi.updateCartItem(productId, Math.max(0, quantity))
        setCart(updated)
      } catch (err) {
        showToast.error(err instanceof Error ? err.message : 'Could not update cart.')
      } finally {
        setSyncing(false)
      }
    },
    [user]
  )

  const removeFromCart = useCallback(
    async (productId: number) => {
      if (!user) {
        setAuthModalOpen(true)
        return
      }
      setSyncing(true)
      try {
        const updated = await storeApi.removeCartItem(productId)
        setCart(updated)
        showToast.info('Removed item from cart.')
      } catch (err) {
        showToast.error(err instanceof Error ? err.message : 'Could not remove item.')
      } finally {
        setSyncing(false)
      }
    },
    [user]
  )

  const clearCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART)
      return
    }
    setSyncing(true)
    try {
      const updated = await storeApi.clearCart()
      setCart(updated)
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Could not clear cart.')
    } finally {
      setSyncing(false)
    }
  }, [user])

  const value = useMemo<StoreCartContextValue>(
    () => ({
      ...cart,
      loading,
      syncing,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      refreshCart,
      openLoginForCart,
    }),
    [
      cart,
      loading,
      syncing,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      refreshCart,
      openLoginForCart,
    ]
  )

  return (
    <StoreCartContext.Provider value={value}>
      {children}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => setAuthModalOpen(false)}
        initialMode="step1"
      />
    </StoreCartContext.Provider>
  )
}

export function useStoreCart() {
  const ctx = useContext(StoreCartContext)
  if (!ctx) {
    throw new Error('useStoreCart must be used within a StoreCartProvider')
  }
  return ctx
}
