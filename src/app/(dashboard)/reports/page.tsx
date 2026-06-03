'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { type Sale, type Payment, type Client } from '@/types/database'
import { formatCurrency, getMonthDateRange, getCurrentMonthYear, MONTHS_PT } from '@/lib/utils/formatters'
import { calcDashboardMetrics, calcSalesByDay, calcTopProducts } from '@/lib/utils/calculations'
import { exportClients, exportSales, exportPayments, exportFullReport } from '@/lib/export/excel'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Download, FileSpreadsheet } from 'lucide-react'

export default function ReportsPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'month' | 'custom'>('month')
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthYear())
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      setLoading(true)
      let start: string, end: string

      if (period === 'month') {
        const range = getMonthDateRange(selectedMonth.year, selectedMonth.month)
        start = range.start; end = range.end
      } else {
        start = startDate; end = endDate
        if (!start || !end) { setLoading(false); return }
      }

      const [{ data: s }, { data: p }, { data: c }] = await Promise.all([
        supabase.from('sales').select('*, client:clients(*)').gte('sale_date', start).lte('sale_date', end),
        supabase.from('payments').select('*, sale:sales(*, client:clients(*))').gte('payment_date', start).lte('payment_date', end),
        supabase.from('clients').select('*'),
      ])
      setSales(s || [])
      setPayments(p || [])
      setClients(c || [])
      setLoading(false)
    }
    load()
  }, [period, selectedMonth, startDate, endDate])

  const metrics = calcDashboardMetrics(sales, payments)
  const salesByDay = calcSalesByDay(sales)
  const topProducts = calcTopProducts(sales)

  const metricCards = [
    { label: 'Faturamento recebido', value: formatCurrency(metrics.billingReceived), color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Valor total vendido', value: formatCurrency(metrics.totalSold), color: 'text-fuchsia-600', bg: 'bg-fuchsia-50' },
    { label: 'Valor em aberto', value: formatCurrency(metrics.openValue), color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Ticket médio', value: formatCurrency(metrics.avgTicket), color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Ticket médio (finalizadas)', value: formatCurrency(metrics.avgTicketFinished), color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Vendas finalizadas', value: metrics.finishedSales, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Total de vendas', value: metrics.totalSales, color: 'text-gray-700', bg: 'bg-gray-50' },
    { label: 'Em produção', value: metrics.inProductionSales, color: 'text-violet-600', bg: 'bg-violet-50' },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Relatórios</h1>
          <p className="text-sm text-gray-500">Análise de desempenho e exportações</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-wrap gap-3 items-end">
        <div className="flex gap-2">
          {(['month', 'custom'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition ${
                period === p ? 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              {p === 'month' ? 'Por mês' : 'Período personalizado'}
            </button>
          ))}
        </div>

        {period === 'month' ? (
          <>
            <select
              value={selectedMonth.month}
              onChange={(e) => setSelectedMonth((p) => ({ ...p, month: Number(e.target.value) }))}
              className="px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
            >
              {MONTHS_PT.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
            <select
              value={selectedMonth.year}
              onChange={(e) => setSelectedMonth((p) => ({ ...p, year: Number(e.target.value) }))}
              className="px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
            >
              {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs text-gray-500 mb-1">De</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Até</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white" />
            </div>
          </>
        )}
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metricCards.map(({ label, value, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <p className="text-xs text-gray-500 mb-2">{label}</p>
            <p className={`text-xl font-bold ${loading ? 'text-gray-200' : color}`}>{loading ? '...' : value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Valor por dia</h3>
          {salesByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={salesByDay}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(8)} />
                <YAxis tick={{ fontSize: 11 }} width={50} tickFormatter={(v) => `R$${v}`} />
                <Tooltip formatter={(v) => [formatCurrency(Number(v)), 'Valor']} />
                <Bar dataKey="value" fill="#d946ef" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-44 flex items-center justify-center text-sm text-gray-400">Sem dados</div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Produtos mais vendidos</h3>
          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.map(({ product, count, value }, i) => (
                <div key={product} className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-fuchsia-400" />
                  <span className="text-xs flex-1 text-gray-600 truncate">{product}</span>
                  <span className="text-xs text-gray-500">{count}x</span>
                  <span className="text-xs font-bold text-gray-700">{formatCurrency(value)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-sm text-gray-400">Sem dados</div>
          )}
        </div>
      </div>

      {/* Export buttons */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <FileSpreadsheet size={16} className="text-fuchsia-500" />
          Exportar para Excel
        </h3>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Exportar clientes', fn: () => exportClients(clients) },
            { label: 'Exportar vendas', fn: () => exportSales(sales, payments) },
            { label: 'Exportar pagamentos', fn: () => exportPayments(payments) },
            { label: 'Relatório completo', fn: () => exportFullReport(clients, sales, payments), highlight: true },
          ].map(({ label, fn, highlight }) => (
            <button
              key={label}
              onClick={fn}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                highlight
                  ? 'bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white shadow hover:opacity-90'
                  : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Download size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
