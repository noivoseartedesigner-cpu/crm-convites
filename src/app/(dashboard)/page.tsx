'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  formatCurrency,
  formatDate,
  formatRelativeDate,
  daysUntil,
  getMonthDateRange,
  getCurrentMonthYear,
  MONTHS_PT,
} from '@/lib/utils/formatters'
import {
  calcDashboardMetrics,
  calcSalesByDay,
  calcTopProducts,
  calcReceiptsByMonth,
} from '@/lib/utils/calculations'
import { SALE_STATUS_LABELS, PRODUCT_LABELS, type Sale, type Payment } from '@/types/database'
import StatusBadge from '@/components/sales/StatusBadge'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import {
  TrendingUp, DollarSign, AlertCircle, CheckCircle2,
  Clock, Layers, Eye, Hourglass, ArrowRight,
} from 'lucide-react'
import Link from 'next/link'

const CHART_COLORS = ['#d946ef', '#a855f7', '#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4']

export default function DashboardPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [allPayments, setAllPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthYear())
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { start, end } = getMonthDateRange(selectedMonth.year, selectedMonth.month)

      const [{ data: salesData }, { data: paymentsData }, { data: allPaymentsData }] = await Promise.all([
        supabase.from('sales').select('*, client:clients(*)').gte('sale_date', start).lte('sale_date', end),
        supabase.from('payments').select('*').gte('payment_date', start).lte('payment_date', end),
        supabase.from('payments').select('*').order('payment_date', { ascending: true }),
      ])

      setSales(salesData || [])
      setPayments(paymentsData || [])
      setAllPayments(allPaymentsData || [])
      setLoading(false)
    }
    load()
  }, [selectedMonth])

  const metrics = calcDashboardMetrics(sales, payments)
  const salesByDay = calcSalesByDay(sales)
  const topProducts = calcTopProducts(sales)
  const receiptsByMonth = calcReceiptsByMonth(allPayments).slice(-6)

  // Alertas
  const [attentionSales, setAttentionSales] = useState<Sale[]>([])
  useEffect(() => {
    async function loadAlerts() {
      const now = new Date().toISOString().split('T')[0]
      const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0]
      const oneDayAgo = new Date(Date.now() - 86400000).toISOString().split('T')[0]

      const { data } = await supabase
        .from('sales')
        .select('*, client:clients(*)')
        .or(
          `and(status.eq.dados_pendentes,sale_date.lte.${twoDaysAgo}),` +
          `and(status.eq.enviado_aprovacao,updated_at.lte.${oneDayAgo}),` +
          `status.eq.aguardando_restante,` +
          `and(deadline.lte.${now},status.not.in.(finalizado,cancelado))`
        )
        .limit(10)

      setAttentionSales(data || [])
    }
    loadAlerts()
  }, [])

  const statCards = [
    { label: 'Faturamento recebido', value: formatCurrency(metrics.billingReceived), icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Total vendido', value: formatCurrency(metrics.totalSold), icon: TrendingUp, color: 'text-fuchsia-600', bg: 'bg-fuchsia-50' },
    { label: 'Em aberto', value: formatCurrency(metrics.openValue), icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Ticket médio', value: formatCurrency(metrics.avgTicket), icon: Layers, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Vendas iniciadas', value: metrics.totalSales, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Finalizadas', value: metrics.finishedSales, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Em produção', value: metrics.inProductionSales, icon: Layers, color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: 'Aguardando restante', value: metrics.awaitingRemainderSales, icon: Hourglass, color: 'text-rose-600', bg: 'bg-rose-50' },
  ]

  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: MONTHS_PT[i],
  }))

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500">Visão geral do seu negócio</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedMonth.month}
            onChange={(e) => setSelectedMonth((p) => ({ ...p, month: Number(e.target.value) }))}
            className="text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
          >
            {monthOptions.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <select
            value={selectedMonth.year}
            onChange={(e) => setSelectedMonth((p) => ({ ...p, year: Number(e.target.value) }))}
            className="text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
          >
            {[2024, 2025, 2026].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs text-gray-500 font-medium leading-tight">{label}</p>
              <div className={`p-2 rounded-xl ${bg}`}>
                <Icon size={15} className={color} />
              </div>
            </div>
            <p className={`text-xl font-bold ${loading ? 'text-gray-300' : 'text-gray-900'}`}>
              {loading ? '...' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Vendas por dia */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Vendas por dia</h3>
          {salesByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={salesByDay}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d946ef" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#d946ef" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(8)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${v}`} width={50} />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), 'Valor']}
                  labelFormatter={(l) => formatDate(l)}
                />
                <Area type="monotone" dataKey="value" stroke="#d946ef" strokeWidth={2} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-44 flex items-center justify-center text-sm text-gray-400">
              Nenhuma venda neste período
            </div>
          )}
        </div>

        {/* Produtos */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Produtos mais vendidos</h3>
          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.slice(0, 5).map(({ product, count }, i) => (
                <div key={product} className="flex items-center gap-3">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                  />
                  <span className="text-xs text-gray-600 flex-1 truncate">
                    {PRODUCT_LABELS[product as keyof typeof PRODUCT_LABELS] || product}
                  </span>
                  <span className="text-xs font-bold text-gray-700">{count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-sm text-gray-400">
              Sem dados
            </div>
          )}
        </div>
      </div>

      {/* Recebimentos por mês */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Recebimentos por mês</h3>
        {receiptsByMonth.length > 0 ? (
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={receiptsByMonth}>
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={(v) => {
                const [y, m] = v.split('-')
                return MONTHS_PT[Number(m) - 1]?.slice(0, 3) || v
              }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} width={45} />
              <Tooltip formatter={(v) => [formatCurrency(Number(v)), 'Recebido']} />
              <Bar dataKey="value" fill="#d946ef" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-32 flex items-center justify-center text-sm text-gray-400">
            Sem dados de recebimentos
          </div>
        )}
      </div>

      {/* Precisa de atenção */}
      {attentionSales.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle size={17} className="text-amber-600" />
            <h3 className="text-sm font-semibold text-amber-800">Precisa de atenção hoje</h3>
            <span className="ml-auto text-xs bg-amber-200 text-amber-800 rounded-full px-2 py-0.5 font-medium">
              {attentionSales.length}
            </span>
          </div>
          <div className="space-y-2">
            {attentionSales.map((sale) => {
              const days = daysUntil(sale.deadline)
              return (
                <Link
                  key={sale.id}
                  href={`/sales/${sale.id}`}
                  className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-amber-100 hover:border-amber-300 transition group"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">{sale.event_name}</p>
                    <p className="text-xs text-gray-500">{sale.client?.name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={sale.status} size="sm" />
                    {days !== null && days <= 0 && (
                      <span className="text-xs text-red-500 font-medium">Prazo vencido</span>
                    )}
                    <ArrowRight size={14} className="text-gray-300 group-hover:text-gray-500 transition" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
