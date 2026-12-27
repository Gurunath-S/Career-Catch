import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MagnifyingGlass, Receipt, Eye, X, WarningCircle } from '@phosphor-icons/react'
import type { StoreOrder, StoreOrderStatus } from '@careercatch/shared-types'
import { adminApi } from '../../services/adminApi'
import { AdminCard, StatusBadge } from '../../components/ui/AdminPrimitives'
import { showToast } from '../../lib/toast'

const ORDER_STATUSES: StoreOrderStatus[] = [
  'DEMO_PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]

function labelForOrderStatus(status: string): string {
  switch (status) {
    case 'DEMO_PENDING':
      return 'Demo Pending'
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

export function StoreOrdersPanel() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null)

  const ordersQuery = useQuery({
    queryKey: ['admin', 'store', 'orders', { search, statusFilter }],
    queryFn: ({ signal }) =>
      adminApi.listStoreOrders({ search, status: statusFilter, limit: 50 }, signal),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: StoreOrderStatus }) =>
      adminApi.updateStoreOrderStatus(id, { status }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'store'] })
      setSelectedOrder((prev) => (prev?.id === updated.id ? updated : prev))
      showToast.success(`Order ${updated.orderNumber} updated to ${labelForOrderStatus(updated.status)}.`)
    },
    onError: (err) => {
      showToast.error(err instanceof Error ? err.message : 'Failed to update order status.')
    },
  })

  const orders = ordersQuery.data?.data ?? []

  return (
    <>
      <AdminCard
        title="Store Orders"
        subtitle="Track customer demo orders and update fulfillment status. Cancelling restores inventory."
      >
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order number, customer name, email, or phone..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#1677FF]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {labelForOrderStatus(s)}
              </option>
            ))}
          </select>
        </div>

        {ordersQuery.isPending ? (
          <div className="py-12 text-center text-xs text-slate-500">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt size={36} weight="duotone" className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">No store orders yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Orders placed via the CareerCatch Store demo checkout will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Items</th>
                  <th className="py-3 px-3">Demo Total</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-slate-900 font-mono">{order.orderNumber}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">{order.customerEmail}</p>
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-semibold">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                    </td>
                    <td className="py-3 px-3 font-extrabold text-slate-900">
                      ₹{Math.round(order.totalAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                        DEMO
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={order.status}
                        disabled={statusMutation.isPending}
                        onChange={(e) =>
                          statusMutation.mutate({
                            id: order.id,
                            status: e.target.value as StoreOrderStatus,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {labelForOrderStatus(s)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="p-1.5 rounded-lg border border-slate-200 text-[#1677FF] hover:bg-blue-50 cursor-pointer"
                        title="Inspect order"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 font-mono">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-[11px] text-slate-500">Demo Order Details</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-amber-900">
                <WarningCircle size={16} weight="fill" className="text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Payment Status: {selectedOrder.paymentStatus}</strong> — Simulated demo order. No real payment was collected.
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-semibold">Fulfillment Status</span>
                <StatusBadge
                  status={selectedOrder.status}
                  customLabel={labelForOrderStatus(selectedOrder.status)}
                />
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1">
                <p className="font-bold text-slate-900">{selectedOrder.customerName}</p>
                <p className="text-slate-600">{selectedOrder.customerEmail}</p>
                <p className="text-slate-600">{selectedOrder.customerPhone}</p>
                {selectedOrder.shippingAddress && (
                  <p className="text-slate-700 pt-2 border-t border-slate-200/70">
                    {selectedOrder.shippingAddress}, {selectedOrder.city}, {selectedOrder.state} -{' '}
                    {selectedOrder.postalCode}
                  </p>
                )}
                {selectedOrder.notes && (
                  <p className="text-slate-500 italic pt-1">Note: {selectedOrder.notes}</p>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{item.productTitle}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.productType} • Qty {item.quantity} × ₹
                        {Math.round(item.unitPrice).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900">
                      ₹{Math.round(item.lineTotal).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-2 border-t border-slate-100">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{Math.round(selectedOrder.subtotal).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span>
                    {selectedOrder.shippingAmount === 0
                      ? 'Free'
                      : `₹${Math.round(selectedOrder.shippingAmount).toLocaleString('en-IN')}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1">
                  <span>Demo Order Total</span>
                  <span>₹{Math.round(selectedOrder.totalAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
