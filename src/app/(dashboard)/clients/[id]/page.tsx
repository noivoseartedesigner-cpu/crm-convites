'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ORIGIN_LABELS, type Client, type Sale } from '@/types/database'
import { formatPhone, formatDate, whatsAppLink } from '@/lib/utils/formatters'
import StatusBadge from '@/components/sales/StatusBadge'
import Link from 'next/link'
import { ArrowLeft, MessageCircle } from 'lucide-react'

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [client, setClient] = useState<Client | null>(null)
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const [{ data: c }, { data: s }] = await Promise.all([
        supabase.from('clients').select('*').eq('id', id).single(),
        supabase
          .from('sales')
          .select('*')
          .eq('client_id', id)
          .order('sale_date', { ascending: false }),
      ])
      setClient(c)
      setSales(s || [])
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-gray-400">
        Carregando...
      </div>
    )
  }

  if (!client) {
    return (
      <div className="text-center text-sm text-gray-500 py-16">
        Cliente não encontrado
      </div>
    )
  }

  const infoFields: [string, string][] = [
    ['Telefone', formatPhone(client.phone)],
    ['Telefone 2', client.phone_secondary ? formatPhone(client.phone_secondary) : '—'],
    ['Instagram', client.instagram || '—'],
    ['Cidade', client.city ? `${client.city}/${client.state}` : '—'],
    ['Origem', ORIGIN_LABELS[client.origin]],
    ['Cadastro', formatDate(client.created_at)],
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/clients" className="p-2 rounded-xl hover:bg-gray-100 transition">
          <ArrowLeft size={18} className="text-gray-500" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">{client.name}</h1>
          <p className="text-sm text-gray-500">{formatPhone(client.phone)}</p>
        </div>
        <a
          href={whatsAppLink(client.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-xl border border-green-200 text-green-600 text-sm font-medium hover:bg-green-50 transition"
        >
          <MessageCircle size={14} />
          WhatsApp
        </a>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 grid grid-cols-2 gap-4">
        {infoFields.map(([label, value]) => (
          <div key={label}>
            <p className="text-xs text-gray-500 mb-0.5">{label}</p>
            <p className="text-sm font-medium text-gray-800">{value}</p>
          </div>
        ))}
        {client.notes && (
          <div className="col-span-2">
            <p className="text-xs text-gray-500 mb-0.5">Observações</p>
            <p className="text-sm text-gray-700">{client.notes}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700">Vendas ({sales.length})</h3>
        </div>
        <div className="divide-y divide-gray-50">
          {sales.map((s) => (
            <div key={s.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-gray-800">{s.event_name}</p>
                <p className="text-xs text-gray-400">{formatDate(s.sale_date)}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={s.status} size="sm" />
                <Link
                  href={`/sales/${s.id}`}
                  className="text-xs text-fuchsia-600 hover:underline font-medium"
                >
                  Ver
                </Link>
              </div>
            </div>
          ))}
          {sales.length === 0 && (
            <p className="text-center text-sm text-gray-400 py-8">Nenhuma venda</p>
          )}
        </div>
      </div>
    </div>
  )
}
