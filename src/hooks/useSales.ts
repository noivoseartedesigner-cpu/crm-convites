'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Sale, SaleFormData, SaleStatus, SaleHistory, Attachment } from '@/types/database'

export function useSales() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchSales = useCallback(async (filters?: {
    status?: SaleStatus
    startDate?: string
    endDate?: string
    clientId?: string
  }) => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from('sales')
      .select('*, client:clients(*)')
      .order('sale_date', { ascending: false })

    if (filters?.status) query = query.eq('status', filters.status)
    if (filters?.startDate) query = query.gte('sale_date', filters.startDate)
    if (filters?.endDate) query = query.lte('sale_date', filters.endDate)
    if (filters?.clientId) query = query.eq('client_id', filters.clientId)

    const { data, error } = await query
    if (error) setError(error.message)
    else setSales(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchSales() }, [fetchSales])

  async function getSale(id: string): Promise<Sale | null> {
    const { data, error } = await supabase
      .from('sales')
      .select('*, client:clients(*)')
      .eq('id', id)
      .single()

    if (error) throw new Error(error.message)
    return data
  }

  async function createSale(data: SaleFormData): Promise<Sale> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Não autenticado')

    const { data: created, error } = await supabase
      .from('sales')
      .insert({ ...data, user_id: user.id })
      .select('*, client:clients(*)')
      .single()

    if (error) throw new Error(error.message)

    // Registrar criação no histórico
    await supabase.from('sale_history').insert({
      user_id: user.id,
      sale_id: created.id,
      event_type: 'sale_created',
      description: `Venda criada: ${created.event_name}`,
      metadata: { product: created.product, total_value: created.total_value },
    })

    setSales((prev) => [created, ...prev])
    return created
  }

  async function updateSale(id: string, data: Partial<SaleFormData>): Promise<Sale> {
    const { data: updated, error } = await supabase
      .from('sales')
      .update(data)
      .eq('id', id)
      .select('*, client:clients(*)')
      .single()

    if (error) throw new Error(error.message)
    setSales((prev) => prev.map((s) => (s.id === id ? updated : s)))
    return updated
  }

  async function updateStatus(id: string, status: SaleStatus): Promise<Sale> {
    return updateSale(id, { status })
  }

  async function deleteSale(id: string) {
    const { error } = await supabase.from('sales').delete().eq('id', id)
    if (error) throw new Error(error.message)
    setSales((prev) => prev.filter((s) => s.id !== id))
  }

  async function getSaleHistory(saleId: string): Promise<SaleHistory[]> {
    const { data, error } = await supabase
      .from('sale_history')
      .select('*')
      .eq('sale_id', saleId)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data || []
  }

  async function addNote(saleId: string, note: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Não autenticado')

    await supabase.from('sale_history').insert({
      user_id: user.id,
      sale_id: saleId,
      event_type: 'note_added',
      description: note,
      metadata: {},
    })
  }

  async function getSaleAttachments(saleId: string): Promise<Attachment[]> {
    const { data, error } = await supabase
      .from('attachments')
      .select('*')
      .eq('sale_id', saleId)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data || []
  }

  async function uploadAttachment(
    saleId: string,
    file: File,
    paymentId?: string
  ): Promise<Attachment> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Não autenticado')

    const ext = file.name.split('.').pop()
    const path = `${user.id}/${saleId}/${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('attachments')
      .upload(path, file)

    if (uploadError) throw new Error(uploadError.message)

    const { data, error } = await supabase
      .from('attachments')
      .insert({
        user_id: user.id,
        sale_id: saleId,
        payment_id: paymentId || null,
        file_name: file.name,
        file_path: path,
        file_type: file.type,
        file_size: file.size,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  }

  async function getAttachmentUrl(filePath: string): Promise<string> {
    const { data } = await supabase.storage
      .from('attachments')
      .createSignedUrl(filePath, 3600) // 1 hora

    return data?.signedUrl || ''
  }

  return {
    sales,
    loading,
    error,
    fetchSales,
    getSale,
    createSale,
    updateSale,
    updateStatus,
    deleteSale,
    getSaleHistory,
    addNote,
    getSaleAttachments,
    uploadAttachment,
    getAttachmentUrl,
  }
}
