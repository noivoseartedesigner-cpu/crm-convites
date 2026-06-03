import { formatCurrency, formatPercent } from '@/lib/utils/formatters'
import { calcSaleFinancials } from '@/lib/utils/calculations'
import type { Sale, Payment } from '@/types/database'
import { cn } from '@/lib/utils/formatters'

interface FinancialSummaryProps {
  sale: Sale
  payments: Payment[]
  compact?: boolean
}

const FINANCIAL_STATUS_CONFIG = {
  sem_pagamento: { label: 'Sem pagamento', color: 'text-gray-500', bg: 'bg-gray-100', bar: 'bg-gray-300' },
  parcial:       { label: 'Pagamento parcial', color: 'text-amber-600', bg: 'bg-amber-50', bar: 'bg-amber-400' },
  pago:          { label: 'Pago', color: 'text-green-600', bg: 'bg-green-50', bar: 'bg-green-500' },
  excedente:     { label: 'Excedente', color: 'text-blue-600', bg: 'bg-blue-50', bar: 'bg-blue-500' },
}

export default function FinancialSummary({ sale, payments, compact = false }: FinancialSummaryProps) {
  const { netValue, received, remaining, percentPaid, financialStatus } = calcSaleFinancials(sale, payments)
  const config = FINANCIAL_STATUS_CONFIG[financialStatus]

  if (compact) {
    return (
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-gray-500">
          <span>Recebido: <span className="font-semibold text-gray-700">{formatCurrency(received)}</span></span>
          <span>Restante: <span className={cn('font-semibold', remaining > 0 ? 'text-rose-600' : 'text-green-600')}>{formatCurrency(remaining)}</span></span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div
            className={cn('h-1.5 rounded-full transition-all', config.bar)}
            style={{ width: `${Math.min(100, percentPaid)}%` }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className={cn('rounded-xl p-4 border', config.bg, 'border-transparent')}>
      <div className="flex items-center justify-between mb-3">
        <span className={cn('text-xs font-semibold uppercase tracking-wide', config.color)}>
          {config.label}
        </span>
        <span className={cn('text-sm font-bold', config.color)}>
          {formatPercent(percentPaid)}
        </span>
      </div>

      <div className="w-full bg-white/60 rounded-full h-2 mb-4">
        <div
          className={cn('h-2 rounded-full transition-all', config.bar)}
          style={{ width: `${Math.min(100, percentPaid)}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="text-center">
          <p className="text-xs text-gray-500 mb-0.5">Total</p>
          <p className="text-sm font-bold text-gray-800">{formatCurrency(netValue)}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500 mb-0.5">Recebido</p>
          <p className="text-sm font-bold text-green-600">{formatCurrency(received)}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500 mb-0.5">Restante</p>
          <p className={cn('text-sm font-bold', remaining > 0 ? 'text-rose-600' : 'text-green-600')}>
            {formatCurrency(remaining)}
          </p>
        </div>
      </div>
    </div>
  )
}
