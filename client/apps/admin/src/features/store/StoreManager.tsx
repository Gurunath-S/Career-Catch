import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Package,
  Tag,
  Receipt,
  CheckCircle,
  Warning,
  CurrencyInr,
} from '@phosphor-icons/react'
import { adminApi } from '../../services/adminApi'
import { StoreProductsPanel } from './StoreProductsPanel'
import { StoreCategoriesPanel } from './StoreCategoriesPanel'
import { StoreOrdersPanel } from './StoreOrdersPanel'

type StoreSubTab = 'products' | 'categories' | 'orders'

export function StoreManager() {
  const [subTab, setSubTab] = useState<StoreSubTab>('products')

  const metricsQuery = useQuery({
    queryKey: ['admin', 'store', 'metrics'],
    queryFn: ({ signal }) => adminApi.getStoreMetrics(signal),
  })

  const metrics = metricsQuery.data

  const metricCards = [
    {
      label: 'Total Products',
      value: metrics ? String(metrics.totalProducts) : '—',
      sub: metrics ? `${metrics.publishedProducts} published` : 'Loading...',
      icon: Package,
      tint: 'bg-blue-50 text-[#1677FF]',
    },
    {
      label: 'Low Stock Items',
      value: metrics ? String(metrics.lowStockProducts) : '—',
      sub: '5 units or fewer',
      icon: Warning,
      tint: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Demo Orders',
      value: metrics ? String(metrics.totalOrders) : '—',
      sub: metrics ? `${metrics.ordersByStatus?.DEMO_PENDING || 0} pending` : 'Loading...',
      icon: Receipt,
      tint: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Demo Order Value',
      value: metrics
        ? `₹${Math.round(metrics.demoRevenue).toLocaleString('en-IN')}`
        : '—',
      sub: 'Simulated — not live revenue',
      icon: CurrencyInr,
      tint: 'bg-violet-50 text-violet-600',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/75 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{card.value}</p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">{card.sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.tint}`}>
                <Icon size={20} weight="bold" />
              </div>
            </div>
          )
        })}
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'products' as StoreSubTab, label: 'Products', icon: Package },
            { id: 'categories' as StoreSubTab, label: 'Categories', icon: Tag },
            { id: 'orders' as StoreSubTab, label: 'Orders', icon: Receipt },
          ].map((tab) => {
            const Icon = tab.icon
            const active = subTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1677FF] text-white shadow-sm shadow-[#1677FF]/25'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon size={15} weight={active ? 'fill' : 'regular'} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
          <CheckCircle size={13} weight="bold" />
          Demo Checkout Mode Active
        </span>
      </div>

      {subTab === 'products' && <StoreProductsPanel />}
      {subTab === 'categories' && <StoreCategoriesPanel />}
      {subTab === 'orders' && <StoreOrdersPanel />}
    </div>
  )
}
