'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  SALE_STATUS_LABELS, PRODUCT_LABELS, EVENT_TYPE_LABELS,
  type Sale, type Payment, type SaleStatus,
} from '@/types/database'
import {
  formatCurrency, formatDate, formatPhone, cn,
} from '@/lib/utils/formatters'
import { calcReceived, calcNetValue } from '@/lib/utils/calculations'
import StatusBadge from '@/components/sales/StatusBadge'
import Link from 'next/link'
import { Plus, Search, MessageCircle } from 'lucide-react'
import { whatsAppLink } from '@/lib/utils/formatters'

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<SaleStatus | ''>('')
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const [{ data: s }, { data: p }] = await Promise.all([
        supabase
          .from('sales')
          .select('*, client:clients(*)')
          .order('sale_date', { ascending: false }),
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

  const filtered = sales.filter((s) => {
    const matchSearch =
      !search ||
      s.event_name.toLowerCase().includes(search.toLowerCase()) ||
      s.client?.name?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusFilter || s.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Vendas</h1>
          <p className="text-sm text-gray-500">{filtered.length} vendas encontradas</p>
        </div>
        <Link
          href="/sales/new"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white text-sm font-semibold shadow hover:opacity-90 transition"
        >
          <Plus size={16} />
          Nova venda
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por cliente ou evento..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as SaleStatus | '')}
          className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white min-w-44"
        >
          <option value="">Todos os status</option>
          {Object.entries(SALE_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-sm text-gray-400">
            Carregando...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2">
            <p className="text-sm text-gray-400">Nenhuma venda encontrada</p>
            <Link href="/sales/new" className="text-sm text-fuchsia-600 font-medium hover:underline">
              Criar primeira venda
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Data', 'Cliente', 'Evento', 'Produto', 'Total', 'Recebido', 'Restante', 'Status', ''].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((sale) => {
                  const salePayments = paymentsBySale[sale.id] || []
                  const net = calcNetValue(sale.total_value, sale.discount)
                  const received = calcReceived(salePayments)
                  const remaining = net - received

                  return (
                    <tr key={sale.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {formatDate(sale.sale_date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{sale.client?.name}</p>
                        {sale.client?.phone && (
                          <p className="text-xs text-gray-400">{formatPhone(sale.client.phone)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700 font-medium">{sale.event_name}</td>
                      <td className="px-4 py-3 text-xs text-purple-600 font-medium whitespace-nowrap">
                        {PRODUCT_LABELS[sale.product]}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-700 whitespace-nowrap">
                        {formatCurrency(net)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-green-600 whitespace-nowrap">
                        {formatCurrency(received)}
                      </td>
                      <td className={cn(
                        'px-4 py-3 font-semibold whitespace-nowrap',
                        remaining > 0 ? 'text-rose-500' : 'text-gray-400'
                      )}>
                        {formatCurrency(remaining)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={sale.status} size="sm" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {sale.client?.phone && (
                            <a
                              href={whatsAppLink(sale.client.phone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-green-500 hover:text-green-600 transition"
                              title="Abrir WhatsApp"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                          <Link
                            href={`/sales/${sale.id}`}
                            className="text-xs text-fuchsia-600 hover:text-fuchsia-800 font-medium whitespace-nowrap"
                          >
                            Ver detalhes
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
