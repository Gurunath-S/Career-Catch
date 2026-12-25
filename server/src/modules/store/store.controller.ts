import { Request, Response, NextFunction } from 'express'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import { Prisma } from '@prisma/client'
import { prisma } from '../../config/db'
import { config } from '../../config/env'
import { successResponse, paginatedResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { AuthRequest } from '../../middlewares/auth'
import { logAuditEvent } from '../audit/audit.service'
import type { Role } from '@careercatch/shared-types'

const FREE_SHIPPING_THRESHOLD = 999
const FLAT_SHIPPING_FEE = 99
const LOW_STOCK_THRESHOLD = 5

const PRODUCT_INCLUDE = {
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} as const

function extractOptionalStudent(req: Request): { id: string; email: string; name: string; role: Role } | null {
  let token: string | undefined
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1]
  } else if (req.cookies?.careercatch_student_session) {
    token = req.cookies.careercatch_student_session
  }
  if (!token) return null

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      id: string
      email: string
      name: string
      role: Role
    }
    if (decoded.role !== 'STUDENT') return null
    return decoded
  } catch {
    return null
  }
}

function generateOrderNumber(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `CC-ST-${y}${m}${d}-${rand}`
}

function computeTotals(
  items: Array<{ unitPrice: number; quantity: number; productType: string }>
) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const roundedSubtotal = Math.round(subtotal * 100) / 100
  const requiresShipping = items.some((item) => item.productType === 'PHYSICAL')
  const shippingAmount =
    !requiresShipping || roundedSubtotal === 0 || roundedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : FLAT_SHIPPING_FEE
  const taxAmount = 0
  const totalAmount = Math.round((roundedSubtotal + shippingAmount + taxAmount) * 100) / 100

  return {
    subtotal: roundedSubtotal,
    shippingAmount,
    taxAmount,
    totalAmount,
    requiresShipping,
  }
}

function parsePositiveInt(value: string | string[] | undefined, label = 'ID'): number {
  const raw = Array.isArray(value) ? value[0] : value
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw ApiError.badRequest(`Invalid ${label}`)
  }
  return parsed
}

function handlePrismaError(error: unknown, fallbackLabel: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw ApiError.conflict(`A ${fallbackLabel} with that unique value (name, slug, or SKU) already exists`)
    }
    if (error.code === 'P2025') {
      throw ApiError.notFound(`${fallbackLabel} not found`)
    }
    if (error.code === 'P2003') {
      throw ApiError.conflict(`Cannot complete operation: related ${fallbackLabel} records still exist`)
    }
  }
  throw error
}

async function buildServerCartResponse(userId: string) {
  const rows = await prisma.storeCartItem.findMany({
    where: { userId },
    include: {
      product: {
        include: PRODUCT_INCLUDE,
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const activeRows = rows.filter((row) => row.product.isPublished)
  const items = activeRows.map((row) => {
    const lineTotal = Math.round(row.product.price * row.quantity * 100) / 100
    return {
      id: row.id,
      productId: row.productId,
      quantity: row.quantity,
      product: row.product,
      lineTotal,
    }
  })

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const totals = computeTotals(
    items.map((item) => ({
      unitPrice: item.product.price,
      quantity: item.quantity,
      productType: item.product.productType,
    }))
  )

  return {
    items,
    itemCount,
    ...totals,
  }
}

// ─── PUBLIC STOREFRONT ──────────────────────────────────────────────────────

export async function listStoreCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await prisma.storeCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            products: { where: { isPublished: true } },
          },
        },
      },
    })

    const data = categories.map(({ _count, ...rest }) => ({
      ...rest,
      productCount: _count.products,
    }))

    return successResponse(res, data, 'Store categories fetched successfully')
  } catch (error) {
    next(error)
  }
}

export async function listStoreProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      category,
      search,
      productType,
      featured,
      inStock,
      sortBy = 'featured',
      page = '1',
      limit = '12',
    } = req.query

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(String(limit), 10) || 12))

    const andConditions: Prisma.StoreProductWhereInput[] = [{ isPublished: true }]

    if (category && typeof category === 'string' && category !== 'all' && category !== 'ALL') {
      const numericId = Number(category)
      if (Number.isInteger(numericId) && numericId > 0) {
        andConditions.push({ categoryId: numericId })
      } else {
        andConditions.push({
          category: { slug: category.trim().toLowerCase() },
        })
      }
    }

    if (productType && typeof productType === 'string' && ['DIGITAL', 'PHYSICAL'].includes(productType.toUpperCase())) {
      andConditions.push({ productType: productType.toUpperCase() as 'DIGITAL' | 'PHYSICAL' })
    }

    if (featured === 'true') {
      andConditions.push({ isFeatured: true })
    }

    if (inStock === 'true') {
      andConditions.push({ stockQuantity: { gt: 0 } })
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim()
      andConditions.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { shortDescription: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { authorOrBrand: { contains: q, mode: 'insensitive' } },
          { category: { name: { contains: q, mode: 'insensitive' } } },
        ],
      })
    }

    const where: Prisma.StoreProductWhereInput = { AND: andConditions }

    let orderBy: Prisma.StoreProductOrderByWithRelationInput[]
    switch (String(sortBy)) {
      case 'price_asc':
        orderBy = [{ price: 'asc' }, { createdAt: 'desc' }]
        break
      case 'price_desc':
        orderBy = [{ price: 'desc' }, { createdAt: 'desc' }]
        break
      case 'newest':
        orderBy = [{ createdAt: 'desc' }]
        break
      default:
        orderBy = [{ isFeatured: 'desc' }, { createdAt: 'desc' }]
    }

    const [total, products] = await Promise.all([
      prisma.storeProduct.count({ where }),
      prisma.storeProduct.findMany({
        where,
        include: PRODUCT_INCLUDE,
        orderBy,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
    ])

    return paginatedResponse(res, products, pageNum, limitNum, total, 'Store products fetched successfully')
  } catch (error) {
    next(error)
  }
}

export async function getStoreProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const raw = Array.isArray(req.params.idOrSlug) ? req.params.idOrSlug[0] : req.params.idOrSlug
    if (!raw) throw ApiError.badRequest('Product identifier is required')

    const numericId = Number(raw)
    const where: Prisma.StoreProductWhereInput =
      Number.isInteger(numericId) && numericId > 0
        ? { id: numericId, isPublished: true }
        : { slug: raw, isPublished: true }

    const product = await prisma.storeProduct.findFirst({
      where,
      include: PRODUCT_INCLUDE,
    })

    if (!product) {
      throw ApiError.notFound('Product not found')
    }

    const related = await prisma.storeProduct.findMany({
      where: {
        isPublished: true,
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      include: PRODUCT_INCLUDE,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 4,
    })

    return successResponse(res, { product, related }, 'Product fetched successfully')
  } catch (error) {
    next(error)
  }
}

// ─── STUDENT CART ───────────────────────────────────────────────────────────

export async function getCart(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized()
    const cart = await buildServerCartResponse(req.user.id)
    return successResponse(res, cart, 'Cart fetched successfully')
  } catch (error) {
    next(error)
  }
}

export async function addCartItem(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized()
    const { productId, quantity } = req.body as { productId: number; quantity: number }

    const product = await prisma.storeProduct.findFirst({
      where: { id: productId, isPublished: true },
    })
    if (!product) {
      throw ApiError.notFound('Product not found or currently unavailable')
    }

    const existing = await prisma.storeCartItem.findUnique({
      where: { userId_productId: { userId: req.user.id, productId } },
    })

    const desiredQty = (existing?.quantity || 0) + quantity
    if (desiredQty > product.stockQuantity) {
      throw ApiError.conflict(
        product.stockQuantity === 0
          ? `"${product.title}" is currently out of stock`
          : `Only ${product.stockQuantity} unit(s) available for "${product.title}"`
      )
    }

    await prisma.storeCartItem.upsert({
      where: { userId_productId: { userId: req.user.id, productId } },
      update: { quantity: desiredQty },
      create: { userId: req.user.id, productId, quantity: desiredQty },
    })

    const cart = await buildServerCartResponse(req.user.id)
    return successResponse(res, cart, 'Item added to cart', 201)
  } catch (error) {
    next(error)
  }
}

export async function updateCartItem(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized()
    const productId = parsePositiveInt(req.params.productId, 'product ID')
    const { quantity } = req.body as { quantity: number }

    if (quantity === 0) {
      await prisma.storeCartItem.deleteMany({
        where: { userId: req.user.id, productId },
      })
      const cart = await buildServerCartResponse(req.user.id)
      return successResponse(res, cart, 'Item removed from cart')
    }

    const product = await prisma.storeProduct.findFirst({
      where: { id: productId, isPublished: true },
    })
    if (!product) {
      throw ApiError.notFound('Product not found or currently unavailable')
    }

    if (quantity > product.stockQuantity) {
      throw ApiError.conflict(`Only ${product.stockQuantity} unit(s) available for "${product.title}"`)
    }

    await prisma.storeCartItem.upsert({
      where: { userId_productId: { userId: req.user.id, productId } },
      update: { quantity },
      create: { userId: req.user.id, productId, quantity },
    })

    const cart = await buildServerCartResponse(req.user.id)
    return successResponse(res, cart, 'Cart updated successfully')
  } catch (error) {
    next(error)
  }
}

export async function removeCartItem(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized()
    const productId = parsePositiveInt(req.params.productId, 'product ID')

    await prisma.storeCartItem.deleteMany({
      where: { userId: req.user.id, productId },
    })

    const cart = await buildServerCartResponse(req.user.id)
    return successResponse(res, cart, 'Item removed from cart')
  } catch (error) {
    next(error)
  }
}

export async function clearCart(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized()
    await prisma.storeCartItem.deleteMany({ where: { userId: req.user.id } })
    const cart = await buildServerCartResponse(req.user.id)
    return successResponse(res, cart, 'Cart cleared')
  } catch (error) {
    next(error)
  }
}

// ─── DEMO CHECKOUT & CUSTOMER ORDERS ────────────────────────────────────────

export async function checkoutDemoOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const student = extractOptionalStudent(req)
    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      state,
      postalCode,
      notes,
      items: bodyItems,
    } = req.body as {
      customerName: string
      customerEmail: string
      customerPhone: string
      shippingAddress?: string | null
      city?: string | null
      state?: string | null
      postalCode?: string | null
      notes?: string | null
      items?: Array<{ productId: number; quantity: number }>
    }

    const order = await prisma.$transaction(async (tx) => {
      // Determine requested line items (student DB cart takes priority when bodyItems omitted)
      let requestedItems: Array<{ productId: number; quantity: number }> = []
      if (bodyItems && bodyItems.length > 0) {
        // Deduplicate by productId
        const map = new Map<number, number>()
        for (const entry of bodyItems) {
          map.set(entry.productId, (map.get(entry.productId) || 0) + entry.quantity)
        }
        requestedItems = Array.from(map.entries()).map(([productId, quantity]) => ({
          productId,
          quantity,
        }))
      } else if (student) {
        const dbCart = await tx.storeCartItem.findMany({
          where: { userId: student.id },
          select: { productId: true, quantity: true },
        })
        requestedItems = dbCart
      }

      if (requestedItems.length === 0) {
        throw ApiError.badRequest('Your cart is empty. Add at least one product before checking out.')
      }

      const productIds = requestedItems.map((i) => i.productId)
      const products = await tx.storeProduct.findMany({
        where: { id: { in: productIds } },
      })
      const productMap = new Map(products.map((p) => [p.id, p]))

      const orderItemsData: Array<{
        productId: number
        productTitle: string
        productSlug: string
        productImage: string | null
        productType: 'DIGITAL' | 'PHYSICAL'
        unitPrice: number
        quantity: number
        lineTotal: number
      }> = []

      for (const reqItem of requestedItems) {
        const product = productMap.get(reqItem.productId)
        if (!product || !product.isPublished) {
          throw ApiError.badRequest(`A product in your cart is no longer available.`)
        }

        const updated = await tx.storeProduct.updateMany({
          where: {
            id: product.id,
            isPublished: true,
            stockQuantity: { gte: reqItem.quantity },
          },
          data: {
            stockQuantity: { decrement: reqItem.quantity },
          },
        })

        if (updated.count === 0) {
          throw ApiError.conflict(
            product.stockQuantity === 0
              ? `"${product.title}" is out of stock`
              : `Insufficient stock for "${product.title}". Only ${product.stockQuantity} left.`
          )
        }

        const lineTotal = Math.round(product.price * reqItem.quantity * 100) / 100
        orderItemsData.push({
          productId: product.id,
          productTitle: product.title,
          productSlug: product.slug,
          productImage: product.thumbnailUrl || product.images[0] || null,
          productType: product.productType,
          unitPrice: product.price,
          quantity: reqItem.quantity,
          lineTotal,
        })
      }

      const totals = computeTotals(orderItemsData)

      if (totals.requiresShipping) {
        if (!shippingAddress?.trim() || !city?.trim() || !state?.trim() || !postalCode?.trim()) {
          throw ApiError.badRequest(
            'Shipping address, city, state, and postal code are required for physical products.'
          )
        }
      }

      const createdOrder = await tx.storeOrder.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: student?.id || null,
          customerName,
          customerEmail: customerEmail.toLowerCase(),
          customerPhone,
          shippingAddress: totals.requiresShipping ? shippingAddress?.trim() || null : null,
          city: totals.requiresShipping ? city?.trim() || null : null,
          state: totals.requiresShipping ? state?.trim() || null : null,
          postalCode: totals.requiresShipping ? postalCode?.trim() || null : null,
          notes: notes?.trim() || null,
          subtotal: totals.subtotal,
          taxAmount: totals.taxAmount,
          shippingAmount: totals.shippingAmount,
          totalAmount: totals.totalAmount,
          status: 'DEMO_PENDING',
          paymentStatus: 'DEMO_SIMULATED',
          paymentMethod: 'DEMO_CHECKOUT',
          isDemoOrder: true,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      })

      if (student) {
        await tx.storeCartItem.deleteMany({ where: { userId: student.id } })
      }

      return createdOrder
    })

    return successResponse(
      res,
      order,
      'Demo order placed successfully. No real payment was charged.',
      201
    )
  } catch (error) {
    next(error)
  }
}

export async function listMyStoreOrders(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized()
    const orders = await prisma.storeOrder.findMany({
      where: {
        OR: [
          { userId: req.user.id },
          { customerEmail: req.user.email.toLowerCase() },
        ],
      },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    })

    return successResponse(res, orders, 'Store orders fetched successfully')
  } catch (error) {
    next(error)
  }
}

export async function getStoreOrderByNumber(req: Request, res: Response, next: NextFunction) {
  try {
    const orderNumber = Array.isArray(req.params.orderNumber)
      ? req.params.orderNumber[0]
      : req.params.orderNumber
    if (!orderNumber) throw ApiError.badRequest('Order number is required')

    const student = extractOptionalStudent(req)
    const emailParam = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : ''

    const order = await prisma.storeOrder.findUnique({
      where: { orderNumber },
      include: { items: true },
    })

    if (!order) {
      throw ApiError.notFound('Order not found')
    }

    const isOwnerStudent =
      student &&
      (order.userId === student.id || order.customerEmail.toLowerCase() === student.email.toLowerCase())
    const matchesGuestEmail = Boolean(emailParam && order.customerEmail.toLowerCase() === emailParam)

    if (!isOwnerStudent && !matchesGuestEmail) {
      throw ApiError.forbidden('You do not have access to view this order. Please sign in or verify your order email.')
    }

    return successResponse(res, order, 'Order fetched successfully')
  } catch (error) {
    next(error)
  }
}

// ─── ADMIN STORE MANAGEMENT ─────────────────────────────────────────────────

export async function getAdminStoreMetrics(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const [
      totalProducts,
      publishedProducts,
      lowStockProducts,
      totalCategories,
      totalOrders,
      revenueAgg,
      groupedStatuses,
      recentOrders,
    ] = await Promise.all([
      prisma.storeProduct.count(),
      prisma.storeProduct.count({ where: { isPublished: true } }),
      prisma.storeProduct.count({ where: { stockQuantity: { lte: LOW_STOCK_THRESHOLD } } }),
      prisma.storeCategory.count(),
      prisma.storeOrder.count(),
      prisma.storeOrder.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      prisma.storeOrder.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.storeOrder.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ])

    const ordersByStatus: Record<string, number> = {}
    for (const row of groupedStatuses) {
      ordersByStatus[row.status] = row._count.status
    }

    return successResponse(
      res,
      {
        totalProducts,
        publishedProducts,
        lowStockProducts,
        totalCategories,
        totalOrders,
        demoRevenue: Math.round((revenueAgg._sum.totalAmount || 0) * 100) / 100,
        ordersByStatus,
        recentOrders,
      },
      'Store metrics fetched successfully'
    )
  } catch (error) {
    next(error)
  }
}

export async function listAdminStoreCategories(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const categories = await prisma.storeCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { products: true },
        },
      },
    })

    const data = categories.map(({ _count, ...rest }) => ({
      ...rest,
      productCount: _count.products,
    }))

    return successResponse(res, data, 'Admin store categories fetched')
  } catch (error) {
    next(error)
  }
}

export async function createStoreCategory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { name, slug, description, imageUrl, sortOrder, isActive } = req.body
    const category = await prisma.storeCategory.create({
      data: {
        name,
        slug,
        description: description || null,
        imageUrl: imageUrl || null,
        sortOrder: sortOrder ?? 0,
        isActive: isActive ?? true,
      },
    })

    if (req.user) {
      await logAuditEvent({
        action: 'CREATE_STORE_CATEGORY',
        entity: 'StoreCategory',
        entityId: category.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { name: category.name, slug: category.slug },
        ipAddress: req.ip,
      })
    }

    return successResponse(res, { ...category, productCount: 0 }, 'Category created successfully', 201)
  } catch (error) {
    try {
      handlePrismaError(error, 'category')
    } catch (mapped) {
      next(mapped)
    }
  }
}

export async function updateStoreCategory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'category ID')
    const { name, slug, description, imageUrl, sortOrder, isActive } = req.body

    const category = await prisma.storeCategory.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(slug !== undefined ? { slug } : {}),
        ...(description !== undefined ? { description: description || null } : {}),
        ...(imageUrl !== undefined ? { imageUrl: imageUrl || null } : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
      include: { _count: { select: { products: true } } },
    })

    if (req.user) {
      await logAuditEvent({
        action: 'UPDATE_STORE_CATEGORY',
        entity: 'StoreCategory',
        entityId: category.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { name: category.name, isActive: category.isActive },
        ipAddress: req.ip,
      })
    }

    const { _count, ...rest } = category
    return successResponse(res, { ...rest, productCount: _count.products }, 'Category updated successfully')
  } catch (error) {
    try {
      handlePrismaError(error, 'category')
    } catch (mapped) {
      next(mapped)
    }
  }
}

export async function deleteStoreCategory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'category ID')
    const existingCount = await prisma.storeProduct.count({ where: { categoryId: id } })
    if (existingCount > 0) {
      throw ApiError.conflict(
        `Cannot delete this category because ${existingCount} product(s) are assigned to it. Reassign or delete those products first.`
      )
    }

    const deleted = await prisma.storeCategory.delete({ where: { id } })

    if (req.user) {
      await logAuditEvent({
        action: 'DELETE_STORE_CATEGORY',
        entity: 'StoreCategory',
        entityId: deleted.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { name: deleted.name },
        ipAddress: req.ip,
      })
    }

    return successResponse(res, { id: deleted.id }, 'Category deleted successfully')
  } catch (error) {
    try {
      handlePrismaError(error, 'category')
    } catch (mapped) {
      next(mapped)
    }
  }
}

export async function listAdminStoreProducts(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { search, categoryId, status, page = '1', limit = '50' } = req.query
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 50))

    const andConditions: Prisma.StoreProductWhereInput[] = []
    if (categoryId && categoryId !== 'ALL') {
      const cid = Number(categoryId)
      if (Number.isInteger(cid) && cid > 0) {
        andConditions.push({ categoryId: cid })
      }
    }
    if (status === 'PUBLISHED') {
      andConditions.push({ isPublished: true })
    } else if (status === 'DRAFT') {
      andConditions.push({ isPublished: false })
    } else if (status === 'LOW_STOCK') {
      andConditions.push({ stockQuantity: { lte: LOW_STOCK_THRESHOLD } })
    }
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim()
      andConditions.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { sku: { contains: q, mode: 'insensitive' } },
          { authorOrBrand: { contains: q, mode: 'insensitive' } },
        ],
      })
    }

    const where: Prisma.StoreProductWhereInput = andConditions.length > 0 ? { AND: andConditions } : {}

    const [total, products] = await Promise.all([
      prisma.storeProduct.count({ where }),
      prisma.storeProduct.findMany({
        where,
        include: PRODUCT_INCLUDE,
        orderBy: [{ updatedAt: 'desc' }],
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
    ])

    return paginatedResponse(res, products, pageNum, limitNum, total, 'Admin products fetched')
  } catch (error) {
    next(error)
  }
}

export async function createStoreProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = req.body
    const normalizedImages: string[] = Array.isArray(body.images)
      ? body.images.map((s: string) => s.trim()).filter(Boolean)
      : []
    const thumbnailUrl = body.thumbnailUrl?.trim() || normalizedImages[0] || null

    const product = await prisma.storeProduct.create({
      data: {
        title: body.title,
        slug: body.slug,
        shortDescription: body.shortDescription || null,
        description: body.description,
        categoryId: body.categoryId,
        sku: body.sku?.trim() || null,
        productType: body.productType,
        price: body.price,
        compareAtPrice: body.compareAtPrice ?? null,
        stockQuantity: body.stockQuantity,
        images: normalizedImages,
        thumbnailUrl,
        highlights: Array.isArray(body.highlights) ? body.highlights : [],
        authorOrBrand: body.authorOrBrand || null,
        isPublished: body.isPublished ?? false,
        isFeatured: body.isFeatured ?? false,
      },
      include: PRODUCT_INCLUDE,
    })

    if (req.user) {
      await logAuditEvent({
        action: 'CREATE_STORE_PRODUCT',
        entity: 'StoreProduct',
        entityId: product.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { title: product.title, price: product.price, stockQuantity: product.stockQuantity },
        ipAddress: req.ip,
      })
    }

    return successResponse(res, product, 'Product created successfully', 201)
  } catch (error) {
    try {
      handlePrismaError(error, 'product')
    } catch (mapped) {
      next(mapped)
    }
  }
}

export async function updateStoreProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'product ID')
    const body = req.body

    const normalizedImages: string[] = Array.isArray(body.images)
      ? body.images.map((s: string) => s.trim()).filter(Boolean)
      : []
    const thumbnailUrl =
      body.thumbnailUrl !== undefined
        ? body.thumbnailUrl?.trim() || normalizedImages[0] || null
        : undefined

    const product = await prisma.storeProduct.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.slug !== undefined ? { slug: body.slug } : {}),
        ...(body.shortDescription !== undefined ? { shortDescription: body.shortDescription || null } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
        ...(body.sku !== undefined ? { sku: body.sku?.trim() || null } : {}),
        ...(body.productType !== undefined ? { productType: body.productType } : {}),
        ...(body.price !== undefined ? { price: body.price } : {}),
        ...(body.compareAtPrice !== undefined ? { compareAtPrice: body.compareAtPrice ?? null } : {}),
        ...(body.stockQuantity !== undefined ? { stockQuantity: body.stockQuantity } : {}),
        ...(body.images !== undefined ? { images: normalizedImages } : {}),
        ...(thumbnailUrl !== undefined ? { thumbnailUrl } : {}),
        ...(body.highlights !== undefined ? { highlights: body.highlights } : {}),
        ...(body.authorOrBrand !== undefined ? { authorOrBrand: body.authorOrBrand || null } : {}),
        ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
      },
      include: PRODUCT_INCLUDE,
    })

    if (req.user) {
      await logAuditEvent({
        action: 'UPDATE_STORE_PRODUCT',
        entity: 'StoreProduct',
        entityId: product.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { title: product.title, price: product.price, stockQuantity: product.stockQuantity },
        ipAddress: req.ip,
      })
    }

    return successResponse(res, product, 'Product updated successfully')
  } catch (error) {
    try {
      handlePrismaError(error, 'product')
    } catch (mapped) {
      next(mapped)
    }
  }
}

export async function toggleStoreProductPublish(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'product ID')
    const existing = await prisma.storeProduct.findUnique({ where: { id } })
    if (!existing) throw ApiError.notFound('Product not found')

    const targetState =
      typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : !existing.isPublished

    const updated = await prisma.storeProduct.update({
      where: { id },
      data: { isPublished: targetState },
      include: PRODUCT_INCLUDE,
    })

    if (req.user) {
      await logAuditEvent({
        action: targetState ? 'PUBLISH_STORE_PRODUCT' : 'UNPUBLISH_STORE_PRODUCT',
        entity: 'StoreProduct',
        entityId: updated.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { title: updated.title, isPublished: targetState },
        ipAddress: req.ip,
      })
    }

    return successResponse(
      res,
      updated,
      `Product ${targetState ? 'published' : 'unpublished'} successfully`
    )
  } catch (error) {
    next(error)
  }
}

export async function deleteStoreProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'product ID')
    const deleted = await prisma.storeProduct.delete({ where: { id } })

    if (req.user) {
      await logAuditEvent({
        action: 'DELETE_STORE_PRODUCT',
        entity: 'StoreProduct',
        entityId: deleted.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { title: deleted.title },
        ipAddress: req.ip,
      })
    }

    return successResponse(res, { id: deleted.id }, 'Product deleted successfully')
  } catch (error) {
    try {
      handlePrismaError(error, 'product')
    } catch (mapped) {
      next(mapped)
    }
  }
}

export async function listAdminStoreOrders(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { search, status, page = '1', limit = '25' } = req.query
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 25))

    const andConditions: Prisma.StoreOrderWhereInput[] = []
    if (status && typeof status === 'string' && status !== 'ALL') {
      andConditions.push({ status: status as any })
    }
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim()
      andConditions.push({
        OR: [
          { orderNumber: { contains: q, mode: 'insensitive' } },
          { customerName: { contains: q, mode: 'insensitive' } },
          { customerEmail: { contains: q, mode: 'insensitive' } },
          { customerPhone: { contains: q, mode: 'insensitive' } },
        ],
      })
    }

    const where: Prisma.StoreOrderWhereInput = andConditions.length > 0 ? { AND: andConditions } : {}

    const [total, orders] = await Promise.all([
      prisma.storeOrder.count({ where }),
      prisma.storeOrder.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
    ])

    return paginatedResponse(res, orders, pageNum, limitNum, total, 'Admin orders fetched')
  } catch (error) {
    next(error)
  }
}

export async function getAdminStoreOrder(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'order ID')
    const order = await prisma.storeOrder.findUnique({
      where: { id },
      include: { items: true },
    })
    if (!order) throw ApiError.notFound('Order not found')
    return successResponse(res, order, 'Order fetched successfully')
  } catch (error) {
    next(error)
  }
}

export async function updateAdminStoreOrderStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parsePositiveInt(req.params.id, 'order ID')
    const { status, paymentStatus } = req.body as {
      status: 'DEMO_PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
      paymentStatus?: 'DEMO_SIMULATED' | 'UNPAID' | 'REFUNDED'
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const existing = await tx.storeOrder.findUnique({
        where: { id },
        include: { items: true },
      })
      if (!existing) throw ApiError.notFound('Order not found')

      // Restore inventory once when transitioning into CANCELLED
      if (existing.status !== 'CANCELLED' && status === 'CANCELLED') {
        for (const item of existing.items) {
          if (item.productId) {
            await tx.storeProduct.updateMany({
              where: { id: item.productId },
              data: { stockQuantity: { increment: item.quantity } },
            })
          }
        }
      }

      // If un-cancelling an order, re-verify and decrement inventory
      if (existing.status === 'CANCELLED' && status !== 'CANCELLED') {
        for (const item of existing.items) {
          if (item.productId) {
            const dec = await tx.storeProduct.updateMany({
              where: { id: item.productId, stockQuantity: { gte: item.quantity } },
              data: { stockQuantity: { decrement: item.quantity } },
            })
            if (dec.count === 0) {
              throw ApiError.conflict(`Cannot reopen order: insufficient stock for "${item.productTitle}"`)
            }
          }
        }
      }

      return tx.storeOrder.update({
        where: { id },
        data: {
          status,
          ...(paymentStatus ? { paymentStatus } : {}),
        },
        include: { items: true },
      })
    })

    if (req.user) {
      await logAuditEvent({
        action: 'UPDATE_STORE_ORDER_STATUS',
        entity: 'StoreOrder',
        entityId: updatedOrder.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        details: { orderNumber: updatedOrder.orderNumber, status: updatedOrder.status },
        ipAddress: req.ip,
      })
    }

    return successResponse(res, updatedOrder, 'Order status updated successfully')
  } catch (error) {
    next(error)
  }
}
