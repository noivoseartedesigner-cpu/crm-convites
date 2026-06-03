'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PAYMENT_TYPE_LABELS, PAYMENT_METHOD_LABELS, type Payment } from '@/types/database'
import { formatCurrency, formatDate, cn } from '@/lib/utils/formatters'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('payments')
      .select('*, sale:sales(event_name, client:clients(name))')
      .order('payment_date', { ascending: false })
      .then(({ data }) => {
        setPayments(data || [])
        setLoading(false)
      })
  }, [])

  const total = payments
    .filter((p) => p.type !== 'reembolso')
    .reduce((sum, p) => sum + p.amount, 0)

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Pagamentos</h1>
          <p className="text-sm text-gray-500">{payments.length} registros · Total: {formatCurrency(total)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-sm text-gray-400">Carregando...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Data', 'Cliente', 'Venda', 'Tipo', 'Valor', 'Quem pagou', 'Banco', 'Forma'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(p.payment_date)}</td>
                    <td className="px-4 py-3 text-gray-700">{(p.sale as any)?.client?.name || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{(p.sale as any)?.event_name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {PAYMENT_TYPE_LABELS[p.type]}
                      </span>
                    </td>
                    <td className={cn('px-4 py-3 font-bold whitespace-nowrap', p.type === 'reembolso' ? 'text-red-500' : 'text-green-600')}>
                      {p.type === 'reembolso' ? '-' : '+'}{formatCurrency(p.amount)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{p.paid_by || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{p.bank || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{PAYMENT_METHOD_LABELS[p.method]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {payments.length === 0 && (
              <div className="flex items-center justify-center h-32 text-sm text-gray-400">
                Nenhum pagamento encontrado
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
