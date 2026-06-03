'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getInitials } from '@/lib/utils/formatters'
import type { Profile } from '@/types/database'
import { LogOut, Bell } from 'lucide-react'

interface HeaderProps {
  profile: Profile | null
}

export default function Header({ profile }: HeaderProps) {
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const displayName = profile?.full_name || profile?.email || 'Usuário'
  const initials = getInitials(displayName)

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-2">
        {/* Mobile: brand */}
        <div className="flex items-center gap-2 md:hidden">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center">
            <span className="text-xs">✉️</span>
          </div>
          <span className="font-bold text-sm text-gray-900">CRM Convites</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications placeholder */}
        <button className="p-2 rounded-xl text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition">
          <Bell size={18} />
        </button>

        {/* Avatar + name */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-fuchsia-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
            {initials}
          </div>
          <span className="text-sm font-medium text-gray-700 hidden sm:block">
            {profile?.business_name || displayName}
          </span>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-500 transition"
          title="Sair"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  )
}
