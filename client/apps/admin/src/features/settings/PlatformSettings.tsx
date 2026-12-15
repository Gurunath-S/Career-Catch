import { Gear } from '@phosphor-icons/react'
import { AdminCard } from '../../components/ui/AdminPrimitives'

export function PlatformSettings() {
  return (
    <div className="w-full">
      <AdminCard bodyClassName="py-20 px-6">
        <div className="max-w-md mx-auto text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1677FF] flex items-center justify-center mx-auto border border-blue-100">
            <Gear size={28} weight="duotone" />
          </div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#1677FF] bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
            Coming Soon
          </span>
          <h2 className="text-lg font-bold text-slate-900">
            Platform Settings are Coming Soon
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Workspace preferences, staff permissions, and system configuration controls will be
            available here in an upcoming update.
          </p>
        </div>
      </AdminCard>
    </div>
  )
}
