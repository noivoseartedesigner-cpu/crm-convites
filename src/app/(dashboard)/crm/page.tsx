'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { KANBAN_COLUMNS, PRODUCT_LABELS, type Sale, type Payment, type SaleStatus } from '@/types/database'
import { formatCurrency, formatDate, formatPhone, whatsAppLink, cn } from '@/lib/utils/formatters'
import { calcReceived, calcNetValue } from '@/lib/utils/calculations'
import StatusBadge from '@/components/sales/StatusBadge'
import Link from 'next/link'
import { MessageCircle, ExternalLink, AlertTriangle, Calendar } from 'lucide-react'

export default function CRMPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const [{ data: s }, { data: p }] = await Promise.all([
        supabase
          .from('sales')
          .select('*, client:clients(*)')
          .not('status', 'in', '(negociando,cancelado)')
          .order('updated_at', { ascending: false }),
        supabase.from('payments').select('*'),
      ])
      setSales(s || [])
      setPayments(p || [])
      setLoading(false)
    }
    load()
  }, [])

  const paymentsBySale: Record<string, Payment[]> = {}
  payments.forEach((p) => {
    if (!paymentsBySale[p.sale_id]) paymentsBySale[p.sale_id] = []
    paymentsBySale[p.sale_id].push(p)
  })

  const salesByStatus: Record<string, Sale[]> = {}
  KANBAN_COLUMNS.forEach((col) => {
    salesByStatus[col] = []
  })
  sales.forEach((s) => {
    if (salesByStatus[s.status]) salesByStatus[s.status].push(s)
  })

  const isOverdue = (deadline: string | null) =>
    deadline ? new Date(deadline) < new Date() : false

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        Carregando CRM...
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-gray-900">CRM</h1>
        <p className="text-sm text-gray-500">Visão kanban de todas as vendas ativas</p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 'calc(100vh - 180px)' }}>
        {KANBAN_COLUMNS.map((status) => {
          const columnSales = salesByStatus[status] || []
          return (
            <div key={status} className="flex-shrink-0 w-72">
              <div className="flex items-center justify-between mb-3">
                <StatusBadge status={status} />
                <span className="text-xs font-semibold text-gray-400 bg-gray-100 rounded-full px-2 py-0.5">
                  {columnSales.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {columnSales.map((sale) => {
                  const salePayments = paymentsBySale[sale.id] || []
                  const net = calcNetValue(sale.total_value, sale.discount)
                  const received = calcReceived(salePayments)
                  const remaining = net - received
                  const overdue = isOverdue(sale.deadline)

                  return (
                    <div
                      key={sale.id}
                      className={cn(
                        'bg-white rounded-xl border shadow-sm p-4 transition hover:shadow-md',
                        overdue ? 'border-red-200' : 'border-gray-100'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <p className="text-sm font-semibold text-gray-800 leading-tight">
                          {sale.event_name}
                        </p>
                        {overdue && (
                          <AlertTriangle size={13} className="text-red-400 shrink-0 mt-0.5" />
                        )}
                      </div>

                      <p className="text-xs text-gray-500 mb-1">{sale.client?.name}</p>
                      {sale.client?.phone && (
                        <p className="text-xs text-gray-400 mb-2">
                          {formatPhone(sale.client.phone)}
                        </p>
                      )}

                      <p className="text-xs text-purple-600 font-medium mb-3">
                        {PRODUCT_LABELS[sale.product]}
                      </p>

                      <div className="border-t border-gray-50 pt-2.5 space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Total</span>
                          <span className="font-semibold text-gray-700">{formatCurrency(net)}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Recebido</span>
                          <span className="font-semibold text-green-600">{formatCurrency(received)}</span>
                        </div>
                        {remaining > 0 && (
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">Restante</span>
                            <span className="font-semibold text-rose-500">{formatCurrency(remaining)}</span>
                          </div>
                        )}
                      </div>

                      {sale.deadline && (
                        <div
                          className={cn(
                            'flex items-center gap-1 mt-2 text-xs',
                            overdue ? 'text-red-500' : 'text-gray-400'
                          )}
                        >
                          <Calendar size={11} />
                          <span>Prazo: {formatDate(sale.deadline)}</span>
                        </div>
                      )}

                      <div className="flex gap-2 mt-3 pt-2.5 border-t border-gray-50">
                        {sale.client?.phone && (
                          <a
                            href={whatsAppLink(sale.client.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 font-medium"
                          >
                            <MessageCircle size={13} />
                            WhatsApp
                          </a>
                        )}
                        <Link
                          href={`/sales/${sale.id}`}
                          className="flex items-center gap-1 text-xs text-fuchsia-600 hover:text-fuchsia-700 font-medium ml-auto"
                        >
                          <ExternalLink size={13} />
                          Detalhes
                        </Link>
                      </div>
                    </div>
                  )
                })}

                {columnSales.length === 0 && (
                  <div className="border-2 border-dashed border-gray-100 rounded-xl p-6 text-center">
                    <p className="text-xs text-gray-300">Nenhuma venda</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
