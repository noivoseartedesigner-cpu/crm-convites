'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  SALE_STATUS_LABELS, PRODUCT_LABELS, EVENT_TYPE_LABELS, PAYMENT_TYPE_LABELS, PAYMENT_METHOD_LABELS,
  type Sale, type Payment, type SaleHistory, type SaleStatus,
} from '@/types/database'
import {
  formatCurrency, formatDate, formatDatetime, formatPhone, whatsAppLink, cn,
} from '@/lib/utils/formatters'
import { calcSaleFinancials } from '@/lib/utils/calculations'
import { READY_MESSAGES } from '@/lib/utils/messages'
import StatusBadge from '@/components/sales/StatusBadge'
import FinancialSummary from '@/components/payments/FinancialSummary'
import Link from 'next/link'
import {
  ArrowLeft, MessageCircle, Copy, Check, Plus, ChevronDown,
  ExternalLink, Clock, DollarSign, FileText, User,
} from 'lucide-react'

export default function SaleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()

  const [sale, setSale] = useState<Sale | null>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [history, setHistory] = useState<SaleHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'details' | 'payments' | 'history' | 'messages'>('details')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showStatusMenu, setShowStatusMenu] = useState(false)

  // Add payment form
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    amount: '', type: 'restante', paid_by: '', bank: '', method: 'pix', notes: '',
  })
  const [paymentLoading, setPaymentLoading] = useState(false)

  // Note
  const [note, setNote] = useState('')
  const [noteLoading, setNoteLoading] = useState(false)

  async function load() {
    const [{ data: s }, { data: p }, { data: h }] = await Promise.all([
      supabase.from('sales').select('*, client:clients(*)').eq('id', id).single(),
      supabase.from('payments').select('*').eq('sale_id', id).order('payment_date', { ascending: false }),
      supabase.from('sale_history').select('*').eq('sale_id', id).order('created_at', { ascending: false }),
    ])
    setSale(s)
    setPayments(p || [])
    setHistory(h || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  async function handleStatusChange(status: SaleStatus) {
    if (!sale) return
    const { data: updated } = await supabase
      .from('sales').update({ status }).eq('id', id).select('*, client:clients(*)').single()
    if (updated) setSale(updated)
    setShowStatusMenu(false)
    load()
  }

  async function handleAddPayment() {
    if (!paymentForm.amount) return
    setPaymentLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('payments').insert({
      sale_id: id, user_id: user.id,
      payment_date: paymentForm.payment_date,
      amount: parseFloat(paymentForm.amount),
      type: paymentForm.type,
      paid_by: paymentForm.paid_by || null,
      bank: paymentForm.bank || null,
      method: paymentForm.method,
      notes: paymentForm.notes || null,
    })

    setShowPaymentForm(false)
    setPaymentForm({ payment_date: new Date().toISOString().split('T')[0], amount: '', type: 'restante', paid_by: '', bank: '', method: 'pix', notes: '' })
    setPaymentLoading(false)
    load()
  }

  async function handleAddNote() {
    if (!note.trim() || !sale) return
    setNoteLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('sale_history').insert({
      user_id: user.id, sale_id: id,
      event_type: 'note_added', description: note, metadata: {},
    })
    setNote('')
    setNoteLoading(false)
    load()
  }

  function copyMessage(text: string, msgId: string) {
    navigator.clipboard.writeText(text)
    setCopiedId(msgId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const inputClass = "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-sm text-gray-400">Carregando...</div>
  }

  if (!sale) {
    return <div className="flex flex-col items-center justify-center h-64 gap-2">
      <p className="text-gray-500">Venda não encontrada</p>
      <Link href="/sales" className="text-sm text-fuchsia-600 hover:underline">Voltar para vendas</Link>
    </div>
  }

  const financials = calcSaleFinancials(sale, payments)

  const statuses: SaleStatus[] = [
    'negociando','entrada_paga','dados_pendentes','em_producao',
    'enviado_aprovacao','ajustes_solicitados','aguardando_restante',
    'finalizado','perdido_parcial','cancelado',
  ]

  const tabs = [
    { key: 'details', label: 'Detalhes', icon: FileText },
    { key: 'payments', label: `Pagamentos (${payments.length})`, icon: DollarSign },
    { key: 'history', label: `Histórico (${history.length})`, icon: Clock },
    { key: 'messages', label: 'Mensagens', icon: MessageCircle },
  ] as const

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/sales" className="p-2 rounded-xl hover:bg-gray-100 transition">
            <ArrowLeft size={18} className="text-gray-500" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{sale.event_name}</h1>
            <p className="text-sm text-gray-500">{sale.client?.name} · {formatDate(sale.sale_date)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {sale.client?.phone && (
            <a
              href={whatsAppLink(sale.client.phone)}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-green-200 text-green-600 text-sm font-medium hover:bg-green-50 transition"
            >
              <MessageCircle size={14} />
              WhatsApp
            </a>
          )}
          <div className="relative">
            <button
              onClick={() => setShowStatusMenu(!showStatusMenu)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-sm font-medium hover:bg-gray-50 transition"
            >
              <StatusBadge status={sale.status} size="sm" />
              <ChevronDown size={14} className="text-gray-400" />
            </button>
            {showStatusMenu && (
              <div className="absolute right-0 top-full mt-1 bg-white rounded-xl border border-gray-200 shadow-lg z-20 py-1 w-52">
                {statuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    className={cn(
                      'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 transition',
                      sale.status === s ? 'font-semibold text-fuchsia-700' : 'text-gray-700'
                    )}
                  >
                    {SALE_STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Financial summary */}
      <FinancialSummary sale={sale} payments={payments} />

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as typeof activeTab)}
              className={cn(
                'flex items-center gap-1.5 px-5 py-3.5 text-sm font-medium border-b-2 transition',
                activeTab === key
                  ? 'border-fuchsia-500 text-fuchsia-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              )}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {/* DETAILS TAB */}
          {activeTab === 'details' && (
            <div className="grid grid-cols-2 gap-6">
              {/* Client info */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <User size={14} className="text-gray-400" /> Cliente
                </h3>
                <div className="space-y-2 text-sm">
                  <p><span className="text-gray-500">Nome:</span> <span className="font-medium text-gray-800 ml-1">{sale.client?.name}</span></p>
                  {sale.client?.phone && (
                    <p><span className="text-gray-500">Telefone:</span> <span className="font-medium text-gray-800 ml-1">{formatPhone(sale.client.phone)}</span></p>
                  )}
                  {sale.client?.instagram && (
                    <p><span className="text-gray-500">Instagram:</span> <span className="font-medium text-gray-800 ml-1">{sale.client.instagram}</span></p>
                  )}
                  {sale.client?.city && (
                    <p><span className="text-gray-500">Cidade:</span> <span className="font-medium text-gray-800 ml-1">{sale.client.city}/{sale.client.state}</span></p>
                  )}
                </div>
                <Link href={`/clients/${sale.client_id}`} className="text-xs text-fuchsia-600 hover:underline flex items-center gap-1">
                  <ExternalLink size={11} /> Ver perfil completo
                </Link>
              </div>

              {/* Sale info */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700">Venda</h3>
                <div className="space-y-2 text-sm">
                  <p><span className="text-gray-500">Produto:</span> <span className="font-medium text-purple-700 ml-1">{PRODUCT_LABELS[sale.product]}</span></p>
                  <p><span className="text-gray-500">Tipo:</span> <span className="font-medium text-gray-800 ml-1">{EVENT_TYPE_LABELS[sale.event_type]}</span></p>
                  {sale.event_date && <p><span className="text-gray-500">Data evento:</span> <span className="font-medium text-gray-800 ml-1">{formatDate(sale.event_date)}</span></p>}
                  {sale.deadline && <p><span className="text-gray-500">Prazo:</span> <span className="font-medium text-gray-800 ml-1">{formatDate(sale.deadline)}</span></p>}
                  <p><span className="text-gray-500">Valor total:</span> <span className="font-bold text-gray-900 ml-1">{formatCurrency(sale.total_value)}</span></p>
                  {sale.discount > 0 && <p><span className="text-gray-500">Desconto:</span> <span className="font-medium text-red-500 ml-1">-{formatCurrency(sale.discount)}</span></p>}
                </div>
              </div>

              {/* Notes */}
              {sale.internal_notes && (
                <div className="col-span-2 bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-semibold text-gray-500 mb-1">Observações internas</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{sale.internal_notes}</p>
                </div>
              )}

              {/* Delivery link */}
              {sale.delivery_link && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-500 mb-1">Link do convite</p>
                  <a href={sale.delivery_link} target="_blank" rel="noopener noreferrer" className="text-sm text-fuchsia-600 hover:underline break-all">
                    {sale.delivery_link}
                  </a>
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS TAB */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">
                  {payments.length} pagamento(s) · Total: {formatCurrency(financials.received)}
                </p>
                <button
                  onClick={() => setShowPaymentForm(!showPaymentForm)}
                  className="flex items-center gap-1.5 text-sm text-fuchsia-600 font-medium hover:text-fuchsia-800"
                >
                  <Plus size={15} />
                  Adicionar pagamento
                </button>
              </div>

              {/* Add payment form */}
              {showPaymentForm && (
                <div className="bg-fuchsia-50 rounded-xl p-4 border border-fuchsia-100 space-y-3">
                  <h4 className="text-sm font-semibold text-fuchsia-800">Novo pagamento</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Data</label>
                      <input type="date" value={paymentForm.payment_date} onChange={(e) => setPaymentForm((p) => ({ ...p, payment_date: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Valor (R$)</label>
                      <input type="number" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))} className={inputClass} placeholder="60.00" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
                      <select value={paymentForm.type} onChange={(e) => setPaymentForm((p) => ({ ...p, type: e.target.value }))} className={inputClass}>
                        <option value="entrada">Entrada</option>
                        <option value="restante">Restante</option>
                        <option value="extra">Extra</option>
                        <option value="reembolso">Reembolso</option>
                        <option value="outro">Outro</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Forma</label>
                      <select value={paymentForm.method} onChange={(e) => setPaymentForm((p) => ({ ...p, method: e.target.value }))} className={inputClass}>
                        <option value="pix">Pix</option>
                        <option value="cartao">Cartão</option>
                        <option value="dinheiro">Dinheiro</option>
                        <option value="outro">Outro</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Quem pagou</label>
                      <input value={paymentForm.paid_by} onChange={(e) => setPaymentForm((p) => ({ ...p, paid_by: e.target.value }))} className={inputClass} placeholder="Ex: João (noivo)" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Banco</label>
                      <input value={paymentForm.bank} onChange={(e) => setPaymentForm((p) => ({ ...p, bank: e.target.value }))} className={inputClass} placeholder="Nubank" />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button onClick={() => setShowPaymentForm(false)} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 rounded-xl border border-gray-200 hover:bg-gray-50">
                      Cancelar
                    </button>
                    <button onClick={handleAddPayment} disabled={paymentLoading} className="px-4 py-2 text-sm bg-fuchsia-600 text-white rounded-xl hover:bg-fuchsia-700 disabled:opacity-60">
                      {paymentLoading ? 'Salvando...' : 'Salvar'}
                    </button>
                  </div>
                </div>
              )}

              {/* Payments list */}
              <div className="space-y-2">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                          {PAYMENT_TYPE_LABELS[p.type]}
                        </span>
                        {p.paid_by && <span className="text-xs text-gray-500">por {p.paid_by}</span>}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatDate(p.payment_date)} · {PAYMENT_METHOD_LABELS[p.method]}
                        {p.bank && ` · ${p.bank}`}
                      </p>
                    </div>
                    <p className={cn('text-sm font-bold', p.type === 'reembolso' ? 'text-red-500' : 'text-green-600')}>
                      {p.type === 'reembolso' ? '-' : '+'}{formatCurrency(p.amount)}
                    </p>
                  </div>
                ))}
                {payments.length === 0 && (
                  <p className="text-center text-sm text-gray-400 py-8">Nenhum pagamento registrado</p>
                )}
              </div>
            </div>
          )}

          {/* HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              {/* Add note */}
              <div className="flex gap-2">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Adicionar observação ao histórico..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 bg-white"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                />
                <button
                  onClick={handleAddNote}
                  disabled={noteLoading || !note.trim()}
                  className="px-4 py-2.5 rounded-xl bg-fuchsia-600 text-white text-sm font-medium hover:bg-fuchsia-700 disabled:opacity-60"
                >
                  Adicionar
                </button>
              </div>

              {/* History list */}
              <div className="space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="flex gap-3 text-sm">
                    <div className="w-1 bg-gray-100 rounded-full shrink-0 mt-1" />
                    <div className="flex-1">
                      <p className="text-gray-700">{h.description}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDatetime(h.created_at)}</p>
                    </div>
                  </div>
                ))}
                {history.length === 0 && (
                  <p className="text-center text-sm text-gray-400 py-8">Sem histórico ainda</p>
                )}
              </div>
            </div>
          )}

          {/* MESSAGES TAB */}
          {activeTab === 'messages' && (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">Clique em copiar e cole no WhatsApp.</p>
              {READY_MESSAGES.map((msg) => {
                const text = msg.getText(sale, payments)
                const copied = copiedId === msg.id
                return (
                  <div key={msg.id} className="border border-gray-100 rounded-xl p-4 hover:border-fuchsia-200 transition">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-semibold text-gray-700">{msg.label}</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => copyMessage(text, msg.id)}
                          className={cn(
                            'flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium transition',
                            copied
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-600 hover:bg-fuchsia-50 hover:text-fuchsia-700'
                          )}
                        >
                          {copied ? <Check size={12} /> : <Copy size={12} />}
                          {copied ? 'Copiado!' : 'Copiar'}
                        </button>
                        {sale.client?.phone && (
                          <a
                            href={whatsAppLink(sale.client.phone, text)}
                            target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-green-50 text-green-600 font-medium hover:bg-green-100 transition"
                          >
                            <MessageCircle size={12} />
                            Abrir WA
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 leading-relaxed">
                      {text}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
