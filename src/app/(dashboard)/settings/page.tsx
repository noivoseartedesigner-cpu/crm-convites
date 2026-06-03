'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types/database'

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(data)
      setLoading(false)
    }
    load()
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!profile) return
    setSaving(true)
    await supabase.from('profiles').update({
      full_name: profile.full_name,
      phone: profile.phone,
      business_name: profile.business_name,
    }).eq('id', profile.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const inputClass = "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
  const labelClass = "block text-sm font-medium text-gray-700 mb-1.5"

  if (loading) return <div className="flex items-center justify-center h-48 text-sm text-gray-400">Carregando...</div>

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Configurações</h1>
        <p className="text-sm text-gray-500">Dados do seu perfil</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className={labelClass}>Nome completo</label>
            <input
              value={profile?.full_name || ''}
              onChange={(e) => setProfile((p) => p ? { ...p, full_name: e.target.value } : p)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Nome do negócio</label>
            <input
              value={profile?.business_name || ''}
              onChange={(e) => setProfile((p) => p ? { ...p, business_name: e.target.value } : p)}
              className={inputClass}
              placeholder="Ex: Ana Convites Digitais"
            />
          </div>
          <div>
            <label className={labelClass}>Telefone / WhatsApp</label>
            <input
              value={profile?.phone || ''}
              onChange={(e) => setProfile((p) => p ? { ...p, phone: e.target.value } : p)}
              className={inputClass}
              placeholder="(11) 99999-9999"
            />
          </div>
          <div>
            <label className={labelClass}>E-mail</label>
            <input value={profile?.email || ''} disabled className={`${inputClass} bg-gray-50 text-gray-400 cursor-not-allowed`} />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white font-semibold text-sm shadow hover:opacity-90 transition disabled:opacity-60"
          >
            {saved ? 'Salvo!' : saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </form>
      </div>
    </div>
  )
}
