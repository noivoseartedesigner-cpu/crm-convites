import * as XLSX from 'xlsx'
import type { Client, Sale, Payment } from '@/types/database'
import {
  SALE_STATUS_LABELS,
  PRODUCT_LABELS,
  EVENT_TYPE_LABELS,
  ORIGIN_LABELS,
  PAYMENT_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@/types/database'
import { formatDate, formatCurrency, formatPhone } from '@/lib/utils/formatters'
import { calcNetValue, calcReceived } from '@/lib/utils/calculations'

// =============================================
// HELPER: download do arquivo
// =============================================
function downloadWorkbook(wb: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(wb, filename)
}

function autoWidth(ws: XLSX.WorkSheet, data: Record<string, unknown>[]) {
  if (!data.length) return
  const keys = Object.keys(data[0])
  const colWidths = keys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...data.map((row) => String(row[key] ?? '').length)
    )
    return { wch: Math.min(maxLen + 2, 50) }
  })
  ws['!cols'] = colWidths
}

// =============================================
// EXPORTAR CLIENTES
// =============================================
export function exportClients(clients: Client[]) {
  const rows = clients.map((c) => ({
    'Nome': c.name,
    'Telefone': formatPhone(c.phone),
    'Telefone 2': c.phone_secondary ? formatPhone(c.phone_secondary) : '',
    'Instagram': c.instagram || '',
    'Cidade': c.city || '',
    'Estado': c.state || '',
    'Origem': ORIGIN_LABELS[c.origin],
    'Observações': c.notes || '',
    'Data de cadastro': formatDate(c.created_at),
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  autoWidth(ws, rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Clientes')
  downloadWorkbook(wb, `clientes_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// =============================================
// EXPORTAR VENDAS
// =============================================
export function exportSales(sales: Sale[], payments: Payment[]) {
  const paymentsBySale: Record<string, Payment[]> = {}
  payments.forEach((p) => {
    if (!paymentsBySale[p.sale_id]) paymentsBySale[p.sale_id] = []
    paymentsBySale[p.sale_id].push(p)
  })

  const rows = sales.map((s) => {
    const net = calcNetValue(s.total_value, s.discount)
    const received = calcReceived(paymentsBySale[s.id] || [])
    const remaining = net - received

    return {
      'Data da venda': formatDate(s.sale_date),
      'Cliente': s.client?.name || '',
      'Telefone': s.client ? formatPhone(s.client.phone) : '',
      'Evento': s.event_name,
      'Tipo de evento': EVENT_TYPE_LABELS[s.event_type],
      'Produto': PRODUCT_LABELS[s.product],
      'Valor total': s.total_value,
      'Desconto': s.discount,
      'Valor líquido': net,
      'Valor recebido': received,
      'Valor restante': remaining,
      'Status': SALE_STATUS_LABELS[s.status],
      'Origem': s.client ? ORIGIN_LABELS[s.client.origin] : '',
      'Prazo': formatDate(s.deadline),
      'Data de finalização': formatDate(s.finished_at),
      'Link do convite': s.delivery_link || '',
      'Observações': s.internal_notes || '',
    }
  })

  const ws = XLSX.utils.json_to_sheet(rows)
  autoWidth(ws, rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Vendas')
  downloadWorkbook(wb, `vendas_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// =============================================
// EXPORTAR PAGAMENTOS
// =============================================
export function exportPayments(payments: Payment[]) {
  const rows = payments.map((p) => ({
    'Data do pagamento': formatDate(p.payment_date),
    'Cliente': p.sale?.client?.name || '',
    'Telefone': p.sale?.client ? formatPhone(p.sale.client.phone) : '',
    'Venda': p.sale?.event_name || '',
    'Tipo de pagamento': PAYMENT_TYPE_LABELS[p.type],
    'Valor pago': p.amount,
    'Quem pagou': p.paid_by || '',
    'Banco': p.bank || '',
    'Forma de pagamento': PAYMENT_METHOD_LABELS[p.method],
    'Status da venda': p.sale ? SALE_STATUS_LABELS[p.sale.status] : '',
    'Observação': p.notes || '',
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  autoWidth(ws, rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Pagamentos')
  downloadWorkbook(wb, `pagamentos_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// =============================================
// EXPORTAR RELATÓRIO COMPLETO (múltiplas abas)
// =============================================
export function exportFullReport(
  clients: Client[],
  sales: Sale[],
  payments: Payment[]
) {
  const wb = XLSX.utils.book_new()

  // Aba clientes
  const clientRows = clients.map((c) => ({
    'Nome': c.name,
    'Telefone': formatPhone(c.phone),
    'Origem': ORIGIN_LABELS[c.origin],
    'Cidade': c.city || '',
    'Data cadastro': formatDate(c.created_at),
  }))
  const wsClients = XLSX.utils.json_to_sheet(clientRows)
  autoWidth(wsClients, clientRows)
  XLSX.utils.book_append_sheet(wb, wsClients, 'Clientes')

  // Aba vendas
  const paymentsBySale: Record<string, Payment[]> = {}
  payments.forEach((p) => {
    if (!paymentsBySale[p.sale_id]) paymentsBySale[p.sale_id] = []
    paymentsBySale[p.sale_id].push(p)
  })

  const saleRows = sales.map((s) => {
    const net = calcNetValue(s.total_value, s.discount)
    const received = calcReceived(paymentsBySale[s.id] || [])
    return {
      'Data': formatDate(s.sale_date),
      'Cliente': s.client?.name || '',
      'Evento': s.event_name,
      'Produto': PRODUCT_LABELS[s.product],
      'Valor líquido': net,
      'Recebido': received,
      'Restante': net - received,
      'Status': SALE_STATUS_LABELS[s.status],
    }
  })
  const wsSales = XLSX.utils.json_to_sheet(saleRows)
  autoWidth(wsSales, saleRows)
  XLSX.utils.book_append_sheet(wb, wsSales, 'Vendas')

  // Aba pagamentos
  const payRows = payments.map((p) => ({
    'Data': formatDate(p.payment_date),
    'Cliente': p.sale?.client?.name || '',
    'Venda': p.sale?.event_name || '',
    'Tipo': PAYMENT_TYPE_LABELS[p.type],
    'Valor': p.amount,
    'Quem pagou': p.paid_by || '',
    'Método': PAYMENT_METHOD_LABELS[p.method],
  }))
  const wsPayments = XLSX.utils.json_to_sheet(payRows)
  autoWidth(wsPayments, payRows)
  XLSX.utils.book_append_sheet(wb, wsPayments, 'Pagamentos')

  // Aba resumo
  const totalSold = sales.reduce((s, v) => s + calcNetValue(v.total_value, v.discount), 0)
  const totalReceived = payments
    .filter((p) => p.type !== 'reembolso')
    .reduce((s, p) => s + p.amount, 0)
  const summaryRows = [
    { 'Métrica': 'Total de clientes', 'Valor': clients.length },
    { 'Métrica': 'Total de vendas', 'Valor': sales.length },
    { 'Métrica': 'Vendas finalizadas', 'Valor': sales.filter((s) => s.status === 'finalizado').length },
    { 'Métrica': 'Valor total vendido', 'Valor': formatCurrency(totalSold) },
    { 'Métrica': 'Valor total recebido', 'Valor': formatCurrency(totalReceived) },
    { 'Métrica': 'Ticket médio', 'Valor': formatCurrency(sales.length ? totalSold / sales.length : 0) },
  ]
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows)
  autoWidth(wsSummary, summaryRows)
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo')

  downloadWorkbook(wb, `relatorio_completo_${new Date().toISOString().slice(0, 10)}.xlsx`)
}
