import { cn } from '@/lib/utils/formatters'
import { SALE_STATUS_LABELS, SALE_STATUS_COLORS, type SaleStatus } from '@/types/database'

interface StatusBadgeProps {
  status: SaleStatus
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        SALE_STATUS_COLORS[status],
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      )}
    >
      {SALE_STATUS_LABELS[status]}
    </span>
  )
}
