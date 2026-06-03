import type { Payment, Sale, FinancialStatus } from '@/types/database'

// =============================================
// CÁLCULOS FINANCEIROS
// =============================================

export function calcNetValue(totalValue: number, discount: number): number {
  return Math.max(0, totalValue - discount)
}

export function calcReceived(payments: Payment[]): number {
  return payments.reduce((sum, p) => {
    if (p.type === 'reembolso') return sum - p.amount
    return sum + p.amount
  }, 0)
}

export function calcRemaining(netValue: number, received: number): number {
  return netValue - received
}

export function calcPercentPaid(received: number, netValue: number): number {
  if (netValue === 0) return 100
  return Math.min(100, (received / netValue) * 100)
}

export function calcFinancialStatus(received: number, netValue: number): FinancialStatus {
  if (received <= 0) return 'sem_pagamento'
  if (received < netValue) return 'parcial'
  if (received === netValue) return 'pago'
  return 'excedente'
}

export interface SaleFinancials {
  netValue: number
  received: number
  remaining: number
  percentPaid: number
  financialStatus: FinancialStatus
}

export function calcSaleFinancials(sale: Sale, payments: Payment[]): SaleFinancials {
  const netValue = calcNetValue(sale.total_value, sale.discount)
  const received = calcReceived(payments)
  const remaining = calcRemaining(netValue, received)
  const percentPaid = calcPercentPaid(received, netValue)
  const financialStatus = calcFinancialStatus(received, netValue)

  return { netValue, received, remaining, percentPaid, financialStatus }
}

// =============================================
// CÁLCULOS DE DASHBOARD
// =============================================

export interface DashboardMetrics {
  billingReceived: number   // faturamento recebido no período
  totalSold: number         // valor total vendido no período
  openValue: number         // valor em aberto
  avgTicket: number         // ticket médio do período
  avgTicketFinished: number // ticket médio das finalizadas
  totalSales: number
  finishedSales: number
  inProductionSales: number
  awaitingApprovalSales: number
  awaitingRemainderSales: number
}

export function calcDashboardMetrics(
  sales: Sale[],
  payments: Payment[]
): DashboardMetrics {
  const paymentsBySale = groupPaymentsBySale(payments)

  const totalSales = sales.length
  const finishedSales = sales.filter((s) => s.status === 'finalizado').length
  const inProductionSales = sales.filter((s) => s.status === 'em_producao').length
  const awaitingApprovalSales = sales.filter((s) => s.status === 'enviado_aprovacao').length
  const awaitingRemainderSales = sales.filter((s) => s.status === 'aguardando_restante').length

  const totalSold = sales.reduce((sum, s) => sum + calcNetValue(s.total_value, s.discount), 0)

  const billingReceived = payments
    .filter((p) => p.type !== 'reembolso')
    .reduce((sum, p) => sum + p.amount, 0)

  const openValue = sales
    .filter((s) => !['finalizado', 'cancelado'].includes(s.status))
    .reduce((sum, s) => {
      const net = calcNetValue(s.total_value, s.discount)
      const recv = calcReceived(paymentsBySale[s.id] || [])
      return sum + Math.max(0, net - recv)
    }, 0)

  const avgTicket = totalSales > 0 ? totalSold / totalSales : 0

  const finishedNetValues = sales
    .filter((s) => s.status === 'finalizado')
    .map((s) => calcNetValue(s.total_value, s.discount))
  const avgTicketFinished =
    finishedNetValues.length > 0
      ? finishedNetValues.reduce((a, b) => a + b, 0) / finishedNetValues.length
      : 0

  return {
    billingReceived,
    totalSold,
    openValue,
    avgTicket,
    avgTicketFinished,
    totalSales,
    finishedSales,
    inProductionSales,
    awaitingApprovalSales,
    awaitingRemainderSales,
  }
}

// =============================================
// HELPERS
// =============================================

export function groupPaymentsBySale(payments: Payment[]): Record<string, Payment[]> {
  return payments.reduce(
    (acc, p) => {
      if (!acc[p.sale_id]) acc[p.sale_id] = []
      acc[p.sale_id].push(p)
      return acc
    },
    {} as Record<string, Payment[]>
  )
}

// Vendas por dia (para gráfico)
export function calcSalesByDay(sales: Sale[]): { date: string; count: number; value: number }[] {
  const map: Record<string, { count: number; value: number }> = {}

  sales.forEach((s) => {
    const d = s.sale_date
    if (!map[d]) map[d] = { count: 0, value: 0 }
    map[d].count += 1
    map[d].value += calcNetValue(s.total_value, s.discount)
  })

  return Object.entries(map)
    .map(([date, v]) => ({ date, ...v }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

// Produtos mais vendidos
export function calcTopProducts(sales: Sale[]): { product: string; count: number; value: number }[] {
  const map: Record<string, { count: number; value: number }> = {}

  sales.forEach((s) => {
    const key = s.product === 'outro' && s.product_custom ? s.product_custom : s.product
    if (!map[key]) map[key] = { count: 0, value: 0 }
    map[key].count += 1
    map[key].value += calcNetValue(s.total_value, s.discount)
  })

  return Object.entries(map)
    .map(([product, v]) => ({ product, ...v }))
    .sort((a, b) => b.count - a.count)
}

// Recebimentos por mês
export function calcReceiptsByMonth(
  payments: Payment[]
): { month: string; value: number }[] {
  const map: Record<string, number> = {}

  payments
    .filter((p) => p.type !== 'reembolso')
    .forEach((p) => {
      const month = p.payment_date.slice(0, 7) // YYYY-MM
      if (!map[month]) map[month] = 0
      map[month] += p.amount
    })

  return Object.entries(map)
    .map(([month, value]) => ({ month, value }))
    .sort((a, b) => a.month.localeCompare(b.month))
}
