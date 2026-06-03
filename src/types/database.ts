// =============================================
// DATABASE TYPES — gerado manualmente para o schema Supabase
// =============================================

export type ClientOrigin = 'anuncio' | 'organico' | 'indicacao' | 'cliente_antigo' | 'outro'
export type EventType = 'casamento' | 'aniversario' | 'quinze_anos' | 'infantil' | 'corporativo' | 'outro'
export type ProductType = 'convite_pdf' | 'envelope_site' | 'premium' | 'manual_padrinhos' | 'identidade_visual' | 'outro'
export type SaleStatus =
  | 'negociando'
  | 'entrada_paga'
  | 'dados_pendentes'
  | 'em_producao'
  | 'enviado_aprovacao'
  | 'ajustes_solicitados'
  | 'aguardando_restante'
  | 'finalizado'
  | 'perdido_parcial'
  | 'cancelado'
export type PaymentType = 'entrada' | 'restante' | 'extra' | 'reembolso' | 'outro'
export type PaymentMethod = 'pix' | 'cartao' | 'dinheiro' | 'outro'
export type FinancialStatus = 'sem_pagamento' | 'parcial' | 'pago' | 'excedente'
export type HistoryEventType =
  | 'sale_created'
  | 'status_changed'
  | 'payment_added'
  | 'attachment_added'
  | 'note_added'
  | 'sale_finished'
  | 'sale_cancelled'

// =============================================
// TABELAS
// =============================================

export interface Profile {
  id: string
  full_name: string | null
  email: string | null
  phone: string | null
  business_name: string | null
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  user_id: string
  name: string
  phone: string
  phone_secondary: string | null
  instagram: string | null
  city: string | null
  state: string | null
  origin: ClientOrigin
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Sale {
  id: string
  user_id: string
  client_id: string
  event_name: string
  event_type: EventType
  event_date: string | null
  product: ProductType
  product_custom: string | null
  total_value: number
  discount: number
  status: SaleStatus
  sale_date: string
  deadline: string | null
  finished_at: string | null
  delivery_link: string | null
  internal_notes: string | null
  created_at: string
  updated_at: string
  // join
  client?: Client
}

export interface Payment {
  id: string
  user_id: string
  sale_id: string
  payment_date: string
  amount: number
  type: PaymentType
  paid_by: string | null
  bank: string | null
  method: PaymentMethod
  notes: string | null
  created_at: string
  updated_at: string
  // join
  sale?: Sale
}

export interface Attachment {
  id: string
  user_id: string
  sale_id: string
  payment_id: string | null
  file_name: string
  file_path: string
  file_type: string | null
  file_size: number | null
  created_at: string
}

export interface SaleHistory {
  id: string
  user_id: string
  sale_id: string
  event_type: HistoryEventType
  description: string
  metadata: Record<string, unknown>
  created_at: string
}

// =============================================
// VIEWS
// =============================================

export interface SaleFinancialSummary {
  sale_id: string
  user_id: string
  event_name: string
  total_value: number
  discount: number
  net_value: number
  received: number
  remaining: number
  financial_status: FinancialStatus
  percent_paid: number
  status: SaleStatus
  sale_date: string
  deadline: string | null
  finished_at: string | null
}

// =============================================
// FORMULÁRIOS (frontend)
// =============================================

export interface ClientFormData {
  name: string
  phone: string
  phone_secondary?: string
  instagram?: string
  city?: string
  state?: string
  origin: ClientOrigin
  notes?: string
}

export interface SaleFormData {
  client_id: string
  event_name: string
  event_type: EventType
  event_date?: string
  product: ProductType
  product_custom?: string
  total_value: number
  discount: number
  status: SaleStatus
  sale_date: string
  deadline?: string
  delivery_link?: string
  internal_notes?: string
}

export interface PaymentFormData {
  sale_id: string
  payment_date: string
  amount: number
  type: PaymentType
  paid_by?: string
  bank?: string
  method: PaymentMethod
  notes?: string
}

// =============================================
// LABELS (para exibição)
// =============================================

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  negociando: 'Negociando',
  entrada_paga: 'Entrada paga',
  dados_pendentes: 'Dados pendentes',
  em_producao: 'Em produção',
  enviado_aprovacao: 'Enviado para aprovação',
  ajustes_solicitados: 'Ajustes solicitados',
  aguardando_restante: 'Aguardando restante',
  finalizado: 'Finalizado',
  perdido_parcial: 'Perdido parcial',
  cancelado: 'Cancelado',
}

export const PRODUCT_LABELS: Record<ProductType, string> = {
  convite_pdf: 'Convite PDF interativo',
  envelope_site: 'Convite envelope + site',
  premium: 'Convite premium',
  manual_padrinhos: 'Manual de padrinhos',
  identidade_visual: 'Identidade visual',
  outro: 'Outro',
}

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  casamento: 'Casamento',
  aniversario: 'Aniversário',
  quinze_anos: '15 anos',
  infantil: 'Infantil',
  corporativo: 'Corporativo',
  outro: 'Outro',
}

export const ORIGIN_LABELS: Record<ClientOrigin, string> = {
  anuncio: 'Anúncio',
  organico: 'Orgânico',
  indicacao: 'Indicação',
  cliente_antigo: 'Cliente antigo',
  outro: 'Outro',
}

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  entrada: 'Entrada',
  restante: 'Restante',
  extra: 'Extra',
  reembolso: 'Reembolso',
  outro: 'Outro',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  outro: 'Outro',
}

// Cores por status (para badges, kanban)
export const SALE_STATUS_COLORS: Record<SaleStatus, string> = {
  negociando:           'bg-slate-100 text-slate-700',
  entrada_paga:         'bg-blue-100 text-blue-700',
  dados_pendentes:      'bg-yellow-100 text-yellow-700',
  em_producao:          'bg-purple-100 text-purple-700',
  enviado_aprovacao:    'bg-cyan-100 text-cyan-700',
  ajustes_solicitados:  'bg-orange-100 text-orange-700',
  aguardando_restante:  'bg-rose-100 text-rose-700',
  finalizado:           'bg-green-100 text-green-700',
  perdido_parcial:      'bg-amber-100 text-amber-700',
  cancelado:            'bg-red-100 text-red-700',
}

// Colunas do Kanban (exclui negociando e cancelado da visão principal)
export const KANBAN_COLUMNS: SaleStatus[] = [
  'entrada_paga',
  'dados_pendentes',
  'em_producao',
  'enviado_aprovacao',
  'ajustes_solicitados',
  'aguardando_restante',
  'finalizado',
  'perdido_parcial',
]
