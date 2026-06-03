'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Payment, PaymentFormData } from '@/types/database'

export function usePayments(saleId?: string) {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchPayments = useCallback(async (filters?: {
    saleId?: string
    startDate?: string
    endDate?: string
  }) => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from('payments')
      .select('*, sale:sales(*, client:clients(*))')
      .order('payment_date', { ascending: false })

    const targetSaleId = filters?.saleId || saleId
    if (targetSaleId) query = query.eq('sale_id', targetSaleId)
    if (filters?.startDate) query = query.gte('payment_date', filters.startDate)
    if (filters?.endDate) query = query.lte('payment_date', filters.endDate)

    const { data, error } = await query
    if (error) setError(error.message)
    else setPayments(data || [])
    setLoading(false)
  }, [saleId])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  async function createPayment(data: PaymentFormData): Promise<Payment> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Não autenticado')

    const { data: created, error } = await supabase
      .from('payments')
      .insert({ ...data, user_id: user.id })
      .select('*, sale:sales(*, client:clients(*))')
      .single()

    if (error) throw new Error(error.message)
    setPayments((prev) => [created, ...prev])
    return created
  }

  async function updatePayment(id: string, data: Partial<PaymentFormData>): Promise<Payment> {
    const { data: updated, error } = await supabase
      .from('payments')
      .update(data)
      .eq('id', id)
      .select('*, sale:sales(*, client:clients(*))')
      .single()

    if (error) throw new Error(error.message)
    setPayments((prev) => prev.map((p) => (p.id === id ? updated : p)))
    return updated
  }

  async function deletePayment(id: string) {
    const { error } = await supabase.from('payments').delete().eq('id', id)
    if (error) throw new Error(error.message)
    setPayments((prev) => prev.filter((p) => p.id !== id))
  }

  return {
    payments,
    loading,
    error,
    fetchPayments,
    createPayment,
    updatePayment,
    deletePayment,
  }
}
