import type {
  StoreCategory,
  StoreProduct,
  StoreCartSummary,
  StoreOrder,
} from '@careercatch/shared-types'
import { API_BASE_URL } from './api'

export interface StoreProductsQuery {
  category?: string
  search?: string
  productType?: 'ALL' | 'DIGITAL' | 'PHYSICAL'
  featured?: boolean
  inStock?: boolean
  sortBy?: 'featured' | 'newest' | 'price_asc' | 'price_desc'
  page?: number
  limit?: number
}

export interface StorePaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface StoreCheckoutPayload {
  customerName: string
  customerEmail: string
  customerPhone: string
  shippingAddress?: string
  city?: string
  state?: string
  postalCode?: string
  notes?: string
  demoAcknowledged: boolean
  items?: Array<{ productId: number; quantity: number }>
}

function getStudentAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('careercatch_student_token')
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
  }
  return headers
}

async function parseStoreResponse<T>(res: Response, fallbackMsg: string): Promise<T> {
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const firstIssue = Array.isArray(json?.errors) ? json.errors[0]?.message : undefined
    throw new Error(firstIssue || json?.message || fallbackMsg)
  }
  return (json?.data ?? json) as T
}

export const storeApi = {
  async getCategories(): Promise<StoreCategory[]> {
    const res = await fetch(`${API_BASE_URL}/store/categories`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    })
    return parseStoreResponse<StoreCategory[]>(res, 'Failed to load store categories')
  },

  async getProducts(
    params: StoreProductsQuery = {}
  ): Promise<{ data: StoreProduct[]; meta: StorePaginationMeta }> {
    const qs = new URLSearchParams()
    qs.set('page', String(Math.max(1, params.page ?? 1)))
    qs.set('limit', String(Math.max(1, params.limit ?? 12)))
    if (params.category && params.category !== 'all' && params.category !== 'ALL') {
      qs.set('category', params.category)
    }
    if (params.search?.trim()) qs.set('search', params.search.trim())
    if (params.productType && params.productType !== 'ALL') {
      qs.set('productType', params.productType)
    }
    if (params.featured) qs.set('featured', 'true')
    if (params.inStock) qs.set('inStock', 'true')
    if (params.sortBy) qs.set('sortBy', params.sortBy)

    const res = await fetch(`${API_BASE_URL}/store/products?${qs.toString()}`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to load store products')
    }
    return {
      data: (json?.data ?? []) as StoreProduct[],
      meta: (json?.meta ?? {
        page: 1,
        limit: params.limit ?? 12,
        total: 0,
        totalPages: 1,
      }) as StorePaginationMeta,
    }
  },

  async getProduct(idOrSlug: string | number): Promise<{ product: StoreProduct; related: StoreProduct[] }> {
    const res = await fetch(`${API_BASE_URL}/store/products/${encodeURIComponent(String(idOrSlug))}`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    })
    return parseStoreResponse<{ product: StoreProduct; related: StoreProduct[] }>(
      res,
      'Failed to load product details'
    )
  },

  // ─── Authenticated Student Cart ─────────────────────────────────────────
  async getCart(): Promise<StoreCartSummary> {
    const res = await fetch(`${API_BASE_URL}/store/cart`, {
      cache: 'no-store',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
    })
    return parseStoreResponse<StoreCartSummary>(res, 'Failed to load cart')
  },

  async addCartItem(productId: number, quantity = 1): Promise<StoreCartSummary> {
    const res = await fetch(`${API_BASE_URL}/store/cart/items`, {
      method: 'POST',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
      body: JSON.stringify({ productId, quantity }),
    })
    return parseStoreResponse<StoreCartSummary>(res, 'Failed to add item to cart')
  },

  async updateCartItem(productId: number, quantity: number): Promise<StoreCartSummary> {
    const res = await fetch(`${API_BASE_URL}/store/cart/items/${productId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
      body: JSON.stringify({ quantity }),
    })
    return parseStoreResponse<StoreCartSummary>(res, 'Failed to update cart item')
  },

  async removeCartItem(productId: number): Promise<StoreCartSummary> {
    const res = await fetch(`${API_BASE_URL}/store/cart/items/${productId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
    })
    return parseStoreResponse<StoreCartSummary>(res, 'Failed to remove item from cart')
  },

  async clearCart(): Promise<StoreCartSummary> {
    const res = await fetch(`${API_BASE_URL}/store/cart`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
    })
    return parseStoreResponse<StoreCartSummary>(res, 'Failed to clear cart')
  },

  // ─── Demo Checkout & Orders ─────────────────────────────────────────────
  async checkoutDemoOrder(payload: StoreCheckoutPayload): Promise<StoreOrder> {
    const res = await fetch(`${API_BASE_URL}/store/checkout`, {
      method: 'POST',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
      body: JSON.stringify(payload),
    })
    return parseStoreResponse<StoreOrder>(res, 'Failed to place demo order')
  },

  async getMyOrders(): Promise<StoreOrder[]> {
    const res = await fetch(`${API_BASE_URL}/store/orders/me`, {
      cache: 'no-store',
      credentials: 'include',
      headers: getStudentAuthHeaders(),
    })
    return parseStoreResponse<StoreOrder[]>(res, 'Failed to load your orders')
  },

  async getOrderByNumber(orderNumber: string, email?: string): Promise<StoreOrder> {
    const qs = email ? `?email=${encodeURIComponent(email.trim())}` : ''
    const res = await fetch(
      `${API_BASE_URL}/store/orders/${encodeURIComponent(orderNumber)}${qs}`,
      {
        cache: 'no-store',
        credentials: 'include',
        headers: getStudentAuthHeaders(),
      }
    )
    return parseStoreResponse<StoreOrder>(res, 'Failed to load order confirmation')
  },
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

export function computeStoreShipping(items: Array<{ productType: string }>, subtotal: number): number {
  const requiresShipping = items.some((i) => i.productType === 'PHYSICAL')
  if (!requiresShipping || subtotal <= 0 || subtotal >= 999) return 0
  return 99
}

export function formatStoreOrderStatus(status: string): string {
  switch (status) {
    case 'DEMO_PENDING':
      return 'Demo Order Pending'
    case 'CONFIRMED':
      return 'Confirmed'
    case 'PROCESSING':
      return 'Processing'
    case 'SHIPPED':
      return 'Shipped'
    case 'DELIVERED':
      return 'Delivered'
    case 'CANCELLED':
      return 'Cancelled'
    default:
      return status
  }
}
