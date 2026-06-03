'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Client, ClientFormData } from '@/types/database'
import { normalizePhone } from '@/lib/utils/formatters'

export function useClients() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchClients = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('name')

    if (error) setError(error.message)
    else setClients(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchClients() }, [fetchClients])

  async function createClient_(data: ClientFormData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Não autenticado')

    // Verificar duplicata de telefone
    const normalizedPhone = normalizePhone(data.phone)
    const { data: existing } = await supabase
      .from('clients')
      .select('id, name')
      .eq('user_id', user.id)
      .eq('phone', normalizedPhone)
      .single()

    if (existing) {
      throw new Error(`Já existe um cliente com este telefone: ${existing.name}`)
    }

    const { data: created, error } = await supabase
      .from('clients')
      .insert({ ...data, phone: normalizedPhone, user_id: user.id })
      .select()
      .single()

    if (error) throw new Error(error.message)
    setClients((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
    return created
  }

  async function updateClient(id: string, data: Partial<ClientFormData>) {
    const update = data.phone
      ? { ...data, phone: normalizePhone(data.phone) }
      : data

    const { data: updated, error } = await supabase
      .from('clients')
      .update(update)
      .eq('id', id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    setClients((prev) => prev.map((c) => (c.id === id ? updated : c)))
    return updated
  }

  async function deleteClient(id: string) {
    const { error } = await supabase.from('clients').delete().eq('id', id)
    if (error) throw new Error(error.message)
    setClients((prev) => prev.filter((c) => c.id !== id))
  }

  return { clients, loading, error, fetchClients, createClient: createClient_, updateClient, deleteClient }
}
