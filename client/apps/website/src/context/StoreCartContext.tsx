'use client'

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react'
import type { StoreProduct, StoreCartItem, StoreCartSummary } from '@careercatch/shared-types'
import { useStudentAuth } from './StudentAuthContext'
import { storeApi, computeStoreShipping } from '@/services/storeApi'
import { showToast } from '@/lib/toast'

const GUEST_CART_STORAGE_KEY = 'careercatch_store_cart'

interface StoredGuestItem {
  productId: number
  quantity: number
  product: StoreProduct
}

interface StoreCartContextValue extends StoreCartSummary {
  loading: boolean
  syncing: boolean
  addToCart: (product: StoreProduct, quantity?: number) => Promise<boolean>
  updateQuantity: (productId: number, quantity: number) => Promise<void>
  removeFromCart: (productId: number) => Promise<void>
  clearCart: () => Promise<void>
  refreshCart: () => Promise<void>
}

const StoreCartContext = createContext<StoreCartContextValue | undefined>(undefined)

function summarizeGuestItems(rows: StoredGuestItem[]): StoreCartSummary {
  const items: StoreCartItem[] = rows.map((row) => ({
    productId: row.productId,
    quantity: row.quantity,
    product: row.product,
    lineTotal: Math.round(row.product.price * row.quantity * 100) / 100,
  }))
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = Math.round(items.reduce((sum, i) => sum + i.lineTotal, 0) * 100) / 100
  const requiresShipping = items.some((i) => i.product.productType === 'PHYSICAL')
  const shippingAmount = computeStoreShipping(
    items.map((i) => ({ productType: i.product.productType })),
    subtotal
  )
  const taxAmount = 0
  const totalAmount = Math.round((subtotal + shippingAmount + taxAmount) * 100) / 100

  return {
    items,
    itemCount,
    subtotal,
    shippingAmount,
    taxAmount,
    totalAmount,
    requiresShipping,
  }
}

function readGuestCart(): StoredGuestItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.productId === 'number' &&
        typeof entry.quantity === 'number' &&
        entry.quantity > 0 &&
        entry.product
    )
  } catch {
    return []
  }
}

function writeGuestCart(items: StoredGuestItem[]) {
  if (typeof window === 'undefined') return
  try {
    if (items.length === 0) {
      localStorage.removeItem(GUEST_CART_STORAGE_KEY)
    } else {
      localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items))
    }
  } catch {
    // Ignore quota errors cleanly
  }
}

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
  const { user, loading: authLoading } = useStudentAuth()
  const [cart, setCart] = useState<StoreCartSummary>(EMPTY_CART)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const mergedForUserRef = useRef<string | null>(null)

  const refreshCart = useCallback(async () => {
    if (authLoading) return
    if (!user) {
      setCart(summarizeGuestItems(readGuestCart()))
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

  // Load initial cart and merge guest items once when student signs in
  useEffect(() => {
    if (authLoading) return

    if (!user) {
      mergedForUserRef.current = null
      setCart(summarizeGuestItems(readGuestCart()))
      setLoading(false)
      return
    }

    const syncAfterLogin = async () => {
      setLoading(true)
      try {
        if (mergedForUserRef.current !== user.id) {
          const guestItems = readGuestCart()
          if (guestItems.length > 0) {
            for (const g of guestItems) {
              try {
                await storeApi.addCartItem(g.productId, g.quantity)
              } catch {
                // Skip items that are out of stock or unpublished
              }
            }
            writeGuestCart([])
          }
          mergedForUserRef.current = user.id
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
  }, [user, authLoading])

  const addToCart = useCallback(
    async (product: StoreProduct, quantity = 1): Promise<boolean> => {
      if (product.stockQuantity <= 0) {
        showToast.error(`"${product.title}" is currently out of stock.`)
        return false
      }

      setSyncing(true)
      try {
        if (user) {
          const updated = await storeApi.addCartItem(product.id, quantity)
          setCart(updated)
          showToast.success(`Added "${product.title}" to cart.`)
          return true
        }

        const current = readGuestCart()
        const idx = current.findIndex((i) => i.productId === product.id)
        const existingQty = idx >= 0 ? current[idx].quantity : 0
        const nextQty = existingQty + quantity

        if (nextQty > product.stockQuantity) {
          showToast.error(
            `Only ${product.stockQuantity} unit(s) available for "${product.title}".`
          )
          return false
        }

        const updatedList: StoredGuestItem[] =
          idx >= 0
            ? current.map((row, i) =>
                i === idx ? { ...row, quantity: nextQty, product } : row
              )
            : [...current, { productId: product.id, quantity: nextQty, product }]

        writeGuestCart(updatedList)
        setCart(summarizeGuestItems(updatedList))
        showToast.success(`Added "${product.title}" to cart.`)
        return true
      } catch (err) {
        showToast.error(err instanceof Error ? err.message : 'Could not add item to cart.')
        return false
      } finally {
        setSyncing(false)
      }
    },
    [user]
  )

  const updateQuantity = useCallback(
    async (productId: number, quantity: number) => {
      setSyncing(true)
      try {
        if (user) {
          const updated = await storeApi.updateCartItem(productId, Math.max(0, quantity))
          setCart(updated)
          return
        }

        const current = readGuestCart()
        if (quantity <= 0) {
          const filtered = current.filter((i) => i.productId !== productId)
          writeGuestCart(filtered)
          setCart(summarizeGuestItems(filtered))
          return
        }

        const target = current.find((i) => i.productId === productId)
        if (!target) return
        if (quantity > target.product.stockQuantity) {
          showToast.error(`Only ${target.product.stockQuantity} unit(s) available.`)
          return
        }

        const next = current.map((i) =>
          i.productId === productId ? { ...i, quantity } : i
        )
        writeGuestCart(next)
        setCart(summarizeGuestItems(next))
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
      setSyncing(true)
      try {
        if (user) {
          const updated = await storeApi.removeCartItem(productId)
          setCart(updated)
        } else {
          const filtered = readGuestCart().filter((i) => i.productId !== productId)
          writeGuestCart(filtered)
          setCart(summarizeGuestItems(filtered))
        }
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
    setSyncing(true)
    try {
      if (user) {
        const updated = await storeApi.clearCart()
        setCart(updated)
      } else {
        writeGuestCart([])
        setCart(EMPTY_CART)
      }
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
    }),
    [cart, loading, syncing, addToCart, updateQuantity, removeFromCart, clearCart, refreshCart]
  )

  return <StoreCartContext.Provider value={value}>{children}</StoreCartContext.Provider>
}

export function useStoreCart() {
  const ctx = useContext(StoreCartContext)
  if (!ctx) {
    throw new Error('useStoreCart must be used within a StoreCartProvider')
  }
  return ctx
}
