'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  PRODUCT_LABELS, EVENT_TYPE_LABELS, ORIGIN_LABELS,
  type Client, type ProductType, type EventType, type SaleStatus, type ClientOrigin,
} from '@/types/database'
import { normalizePhone, formatPhone } from '@/lib/utils/formatters'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'

type Step = 'client' | 'sale' | 'payment'

export default function NewSalePage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState<Step>('client')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Client
  const [clients, setClients] = useState<Client[]>([])
  const [clientMode, setClientMode] = useState<'existing' | 'new'>('new')
  const [selectedClientId, setSelectedClientId] = useState('')
  const [clientSearch, setClientSearch] = useState('')
  const [phoneWarning, setPhoneWarning] = useState('')

  const [clientData, setClientData] = useState({
    name: '', phone: '', phone_secondary: '',
    instagram: '', city: '', state: '', origin: 'organico' as ClientOrigin, notes: '',
  })

  // Sale
  const [saleData, setSaleData] = useState({
    event_name: '', event_type: 'casamento' as EventType,
    event_date: '', product: 'premium' as ProductType,
    product_custom: '', total_value: '', discount: '0',
    status: 'entrada_paga' as SaleStatus,
    sale_date: new Date().toISOString().split('T')[0],
    deadline: '', delivery_link: '', internal_notes: '',
  })

  // Payment
  const [paymentData, setPaymentData] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    amount: '', type: 'entrada', paid_by: '', bank: '', method: 'pix', notes: '',
  })
  const [addPayment, setAddPayment] = useState(true)

  useEffect(() => {
    supabase.from('clients').select('*').order('name').then(({ data }) => setClients(data || []))
  }, [])

  async function checkPhone(phone: string) {
    const normalized = normalizePhone(phone)
    if (normalized.length < 10) { setPhoneWarning(''); return }
    const { data } = await supabase.from('clients').select('name').eq('phone', normalized).single()
    if (data) setPhoneWarning(`Já existe: ${data.name}`)
    else setPhoneWarning('')
  }

  async function handleSubmit() {
    setLoading(true)
    setError('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Não autenticado')

      let clientId = selectedClientId

      // Criar cliente se novo
      if (clientMode === 'new') {
        const phone = normalizePhone(clientData.phone)
        const { data: newClient, error: clientError } = await supabase
          .from('clients')
          .insert({ ...clientData, phone, user_id: user.id })
          .select()
          .single()
        if (clientError) throw new Error(clientError.message)
        clientId = newClient.id
      }

      // Criar venda
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .insert({
          client_id: clientId,
          user_id: user.id,
          event_name: saleData.event_name,
          event_type: saleData.event_type,
          event_date: saleData.event_date || null,
          product: saleData.product,
          product_custom: saleData.product_custom || null,
          total_value: parseFloat(saleData.total_value),
          discount: parseFloat(saleData.discount) || 0,
          status: saleData.status,
          sale_date: saleData.sale_date,
          deadline: saleData.deadline || null,
          delivery_link: saleData.delivery_link || null,
          internal_notes: saleData.internal_notes || null,
        })
        .select()
        .single()
      if (saleError) throw new Error(saleError.message)

      // Histórico de criação
      await supabase.from('sale_history').insert({
        user_id: user.id, sale_id: sale.id,
        event_type: 'sale_created',
        description: `Venda criada: ${sale.event_name}`,
        metadata: {},
      })

      // Criar pagamento se informado
      if (addPayment && paymentData.amount) {
        await supabase.from('payments').insert({
          sale_id: sale.id, user_id: user.id,
          payment_date: paymentData.payment_date,
          amount: parseFloat(paymentData.amount),
          type: paymentData.type,
          paid_by: paymentData.paid_by || null,
          bank: paymentData.bank || null,
          method: paymentData.method,
          notes: paymentData.notes || null,
        })
      }

      router.push(`/sales/${sale.id}`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  const filteredClients = clients.filter((c) =>
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.phone.includes(clientSearch)
  )

  const steps: { key: Step; label: string }[] = [
    { key: 'client', label: 'Cliente' },
    { key: 'sale', label: 'Venda' },
    { key: 'payment', label: 'Pagamento' },
  ]

  const inputClass = "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-400 focus:border-transparent bg-white"
  const labelClass = "block text-sm font-medium text-gray-700 mb-1.5"

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/sales" className="p-2 rounded-xl hover:bg-gray-100 transition">
          <ArrowLeft size={18} className="text-gray-500" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Nova venda</h1>
          <p className="text-sm text-gray-500">Registrar nova venda de convite</p>
        </div>
      </div>

      {/* Steps indicator */}
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              step === s.key
                ? 'bg-fuchsia-100 text-fuchsia-700'
                : steps.findIndex((x) => x.key === step) > i
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-400'
            }`}>
              {steps.findIndex((x) => x.key === step) > i
                ? <CheckCircle2 size={12} />
                : <span>{i + 1}</span>}
              {s.label}
            </div>
            {i < steps.length - 1 && <div className="w-6 h-px bg-gray-200" />}
          </div>
        ))}
      </div>

      {/* Form card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
        {error && (
          <div className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</div>
        )}

        {/* STEP 1: CLIENTE */}
        {step === 'client' && (
          <div className="space-y-4">
            <h2 className="font-semibold text-gray-800">Dados do cliente</h2>

            <div className="flex gap-2">
              {(['new', 'existing'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setClientMode(mode)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium border transition ${
                    clientMode === mode
                      ? 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-700'
                      : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {mode === 'new' ? 'Novo cliente' : 'Cliente existente'}
                </button>
              ))}
            </div>

            {clientMode === 'existing' ? (
              <div className="space-y-3">
                <input
                  placeholder="Buscar cliente por nome ou telefone..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  className={inputClass}
                />
                <div className="max-h-48 overflow-y-auto space-y-1 border border-gray-100 rounded-xl">
                  {filteredClients.slice(0, 20).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setSelectedClientId(c.id); setClientSearch(c.name) }}
                      className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 transition text-sm ${
                        selectedClientId === c.id ? 'bg-fuchsia-50 text-fuchsia-700' : 'text-gray-700'
                      }`}
                    >
                      <span className="font-medium">{c.name}</span>
                      <span className="text-gray-400 ml-2 text-xs">{formatPhone(c.phone)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className={labelClass}>Nome *</label>
                  <input value={clientData.name} onChange={(e) => setClientData((p) => ({ ...p, name: e.target.value }))} className={inputClass} placeholder="Ex: Ana e João" />
                </div>
                <div>
                  <label className={labelClass}>Telefone *</label>
                  <input
                    value={clientData.phone}
                    onChange={(e) => {
                      setClientData((p) => ({ ...p, phone: e.target.value }))
                      checkPhone(e.target.value)
                    }}
                    className={inputClass} placeholder="(11) 99999-9999"
                  />
                  {phoneWarning && <p className="text-xs text-amber-600 mt-1">{phoneWarning}</p>}
                </div>
                <div>
                  <label className={labelClass}>Telefone 2</label>
                  <input value={clientData.phone_secondary} onChange={(e) => setClientData((p) => ({ ...p, phone_secondary: e.target.value }))} className={inputClass} placeholder="(11) 99999-9999" />
                </div>
                <div>
                  <label className={labelClass}>Instagram</label>
                  <input value={clientData.instagram} onChange={(e) => setClientData((p) => ({ ...p, instagram: e.target.value }))} className={inputClass} placeholder="@perfil" />
                </div>
                <div>
                  <label className={labelClass}>Origem</label>
                  <select value={clientData.origin} onChange={(e) => setClientData((p) => ({ ...p, origin: e.target.value as ClientOrigin }))} className={inputClass}>
                    {Object.entries(ORIGIN_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Cidade</label>
                  <input value={clientData.city} onChange={(e) => setClientData((p) => ({ ...p, city: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Estado</label>
                  <input value={clientData.state} onChange={(e) => setClientData((p) => ({ ...p, state: e.target.value }))} className={inputClass} maxLength={2} placeholder="SP" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: VENDA */}
        {step === 'sale' && (
          <div className="space-y-4">
            <h2 className="font-semibold text-gray-800">Dados da venda</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className={labelClass}>Nome do evento / casal *</label>
                <input value={saleData.event_name} onChange={(e) => setSaleData((p) => ({ ...p, event_name: e.target.value }))} className={inputClass} placeholder="Ex: Casamento Ana e João" />
              </div>
              <div>
                <label className={labelClass}>Tipo de evento</label>
                <select value={saleData.event_type} onChange={(e) => setSaleData((p) => ({ ...p, event_type: e.target.value as EventType }))} className={inputClass}>
                  {Object.entries(EVENT_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Data do evento</label>
                <input type="date" value={saleData.event_date} onChange={(e) => setSaleData((p) => ({ ...p, event_date: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Produto *</label>
                <select value={saleData.product} onChange={(e) => setSaleData((p) => ({ ...p, product: e.target.value as ProductType }))} className={inputClass}>
                  {Object.entries(PRODUCT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              {saleData.product === 'outro' && (
                <div>
                  <label className={labelClass}>Produto personalizado</label>
                  <input value={saleData.product_custom} onChange={(e) => setSaleData((p) => ({ ...p, product_custom: e.target.value }))} className={inputClass} />
                </div>
              )}
              <div>
                <label className={labelClass}>Valor total (R$) *</label>
                <input type="number" step="0.01" min="0" value={saleData.total_value} onChange={(e) => setSaleData((p) => ({ ...p, total_value: e.target.value }))} className={inputClass} placeholder="120.00" />
              </div>
              <div>
                <label className={labelClass}>Desconto (R$)</label>
                <input type="number" step="0.01" min="0" value={saleData.discount} onChange={(e) => setSaleData((p) => ({ ...p, discount: e.target.value }))} className={inputClass} placeholder="0.00" />
              </div>
              <div>
                <label className={labelClass}>Data da venda *</label>
                <input type="date" value={saleData.sale_date} onChange={(e) => setSaleData((p) => ({ ...p, sale_date: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Prazo combinado</label>
                <input type="date" value={saleData.deadline} onChange={(e) => setSaleData((p) => ({ ...p, deadline: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Status inicial</label>
                <select value={saleData.status} onChange={(e) => setSaleData((p) => ({ ...p, status: e.target.value as SaleStatus }))} className={inputClass}>
                  <option value="entrada_paga">Entrada paga</option>
                  <option value="dados_pendentes">Dados pendentes</option>
                  <option value="negociando">Negociando</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className={labelClass}>Observações internas</label>
                <textarea rows={2} value={saleData.internal_notes} onChange={(e) => setSaleData((p) => ({ ...p, internal_notes: e.target.value }))} className={inputClass} />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: PAGAMENTO */}
        {step === 'payment' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Pagamento inicial</h2>
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input type="checkbox" checked={addPayment} onChange={(e) => setAddPayment(e.target.checked)} className="rounded" />
                Registrar agora
              </label>
            </div>

            {addPayment && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Data do pagamento</label>
                  <input type="date" value={paymentData.payment_date} onChange={(e) => setPaymentData((p) => ({ ...p, payment_date: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Valor (R$) *</label>
                  <input type="number" step="0.01" min="0" value={paymentData.amount} onChange={(e) => setPaymentData((p) => ({ ...p, amount: e.target.value }))} className={inputClass} placeholder="60.00" />
                </div>
                <div>
                  <label className={labelClass}>Tipo</label>
                  <select value={paymentData.type} onChange={(e) => setPaymentData((p) => ({ ...p, type: e.target.value }))} className={inputClass}>
                    <option value="entrada">Entrada</option>
                    <option value="restante">Restante</option>
                    <option value="extra">Extra</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Forma de pagamento</label>
                  <select value={paymentData.method} onChange={(e) => setPaymentData((p) => ({ ...p, method: e.target.value }))} className={inputClass}>
                    <option value="pix">Pix</option>
                    <option value="cartao">Cartão</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Quem pagou</label>
                  <input value={paymentData.paid_by} onChange={(e) => setPaymentData((p) => ({ ...p, paid_by: e.target.value }))} className={inputClass} placeholder="Ex: Ana (noiva)" />
                </div>
                <div>
                  <label className={labelClass}>Banco / conta</label>
                  <input value={paymentData.bank} onChange={(e) => setPaymentData((p) => ({ ...p, bank: e.target.value }))} className={inputClass} placeholder="Ex: Nubank" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => {
            if (step === 'sale') setStep('client')
            else if (step === 'payment') setStep('sale')
          }}
          className={`px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition ${step === 'client' ? 'invisible' : ''}`}
        >
          Voltar
        </button>

        {step !== 'payment' ? (
          <button
            onClick={() => {
              if (step === 'client') setStep('sale')
              else if (step === 'sale') setStep('payment')
            }}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white text-sm font-semibold shadow hover:opacity-90 transition"
          >
            Continuar
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white text-sm font-semibold shadow hover:opacity-90 transition disabled:opacity-60"
          >
            {loading ? 'Salvando...' : 'Salvar venda'}
          </button>
        )}
      </div>
    </div>
  )
}
