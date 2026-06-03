'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Columns3,
  Users,
  ShoppingBag,
  CreditCard,
  BarChart3,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils/formatters'

const NAV_ITEMS = [
  { href: '/',           label: 'Dashboard',   icon: LayoutDashboard },
  { href: '/crm',        label: 'CRM',         icon: Columns3 },
  { href: '/clients',    label: 'Clientes',    icon: Users },
  { href: '/sales',      label: 'Vendas',      icon: ShoppingBag },
  { href: '/payments',   label: 'Pagamentos',  icon: CreditCard },
  { href: '/reports',    label: 'Relatórios',  icon: BarChart3 },
  { href: '/settings',   label: 'Configurações', icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden md:flex flex-col w-60 bg-white border-r border-gray-100 shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-gray-100">
        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 shadow">
          <span className="text-sm">✉️</span>
        </div>
        <span className="font-bold text-gray-900 text-sm">CRM Convites</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                isActive
                  ? 'bg-fuchsia-50 text-fuchsia-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Icon
                size={17}
                className={isActive ? 'text-fuchsia-600' : 'text-gray-400'}
              />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">v1.0.0 MVP</p>
      </div>
    </aside>
  )
}
