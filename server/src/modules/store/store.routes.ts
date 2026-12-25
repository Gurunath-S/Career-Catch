import { Router } from 'express'
import {
  listStoreCategories,
  listStoreProducts,
  getStoreProduct,
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
  checkoutDemoOrder,
  listMyStoreOrders,
  getStoreOrderByNumber,
  getAdminStoreMetrics,
  listAdminStoreCategories,
  createStoreCategory,
  updateStoreCategory,
  deleteStoreCategory,
  listAdminStoreProducts,
  createStoreProduct,
  updateStoreProduct,
  toggleStoreProductPublish,
  deleteStoreProduct,
  listAdminStoreOrders,
  getAdminStoreOrder,
  updateAdminStoreOrderStatus,
} from './store.controller'
import { authenticate, requireRole, requireAdminCsrf } from '../../middlewares/auth'
import { validateRequest } from '../../middlewares/validate'
import {
  storeCategorySchema,
  storeProductSchema,
  storeCartAddSchema,
  storeCartUpdateSchema,
  storeCheckoutSchema,
  storeOrderStatusUpdateSchema,
} from '@careercatch/shared-types'

export const storeRouter = Router()

// ─── Public Storefront ──────────────────────────────────────────────────────
storeRouter.get('/categories', listStoreCategories)
storeRouter.get('/products', listStoreProducts)
storeRouter.get('/products/:idOrSlug', getStoreProduct)

// ─── Demo Checkout (supports signed-in students & guests; server validates stock & prices) ─
storeRouter.post('/checkout', validateRequest(storeCheckoutSchema), checkoutDemoOrder)

// ─── Student Cart (authenticated) ───────────────────────────────────────────
storeRouter.get('/cart', authenticate('student'), getCart)
storeRouter.post('/cart/items', authenticate('student'), validateRequest(storeCartAddSchema), addCartItem)
storeRouter.put(
  '/cart/items/:productId',
  authenticate('student'),
  validateRequest(storeCartUpdateSchema),
  updateCartItem
)
storeRouter.delete('/cart/items/:productId', authenticate('student'), removeCartItem)
storeRouter.delete('/cart', authenticate('student'), clearCart)

// ─── Customer Orders (specific paths before parameterized) ──────────────────
storeRouter.get('/orders/me', authenticate('student'), listMyStoreOrders)
storeRouter.get('/orders/:orderNumber', getStoreOrderByNumber)

// ─── Admin Store Management ─────────────────────────────────────────────────
storeRouter.get(
  '/admin/metrics',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  getAdminStoreMetrics
)

storeRouter.get(
  '/admin/categories',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  listAdminStoreCategories
)
storeRouter.post(
  '/admin/categories',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(storeCategorySchema),
  createStoreCategory
)
storeRouter.put(
  '/admin/categories/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(storeCategorySchema.partial()),
  updateStoreCategory
)
storeRouter.delete(
  '/admin/categories/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  deleteStoreCategory
)

storeRouter.get(
  '/admin/products',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  listAdminStoreProducts
)
storeRouter.post(
  '/admin/products',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(storeProductSchema),
  createStoreProduct
)
storeRouter.put(
  '/admin/products/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  requireAdminCsrf,
  validateRequest(storeProductSchema.partial()),
  updateStoreProduct
)
storeRouter.patch(
  '/admin/products/:id/publish',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  toggleStoreProductPublish
)
storeRouter.delete(
  '/admin/products/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  deleteStoreProduct
)

storeRouter.get(
  '/admin/orders',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  listAdminStoreOrders
)
storeRouter.get(
  '/admin/orders/:id',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  getAdminStoreOrder
)
storeRouter.patch(
  '/admin/orders/:id/status',
  authenticate('admin'),
  requireRole('SUPER_ADMIN', 'ADMIN'),
  requireAdminCsrf,
  validateRequest(storeOrderStatusUpdateSchema),
  updateAdminStoreOrderStatus
)
