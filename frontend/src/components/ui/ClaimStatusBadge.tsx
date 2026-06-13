// ClaimStatusBadge component
import { cn } from '@/lib/utils'
import { getStatusColor, formatStatusLabel } from '@/lib/utils'
import type { ClaimStatus } from '@/types'

interface ClaimStatusBadgeProps {
  status: ClaimStatus | string
  size?: 'sm' | 'md' | 'lg'
}

export function ClaimStatusBadge({ status, size = 'md' }: ClaimStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium border',
        getStatusColor(status),
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-xs',
        size === 'lg' && 'px-3 py-1.5 text-sm',
      )}
    >
      {formatStatusLabel(status)}
    </span>
  )
}

// Priority badge
interface PriorityBadgeProps {
  priority: string
  size?: 'sm' | 'md'
}

export function PriorityBadge({ priority, size = 'md' }: PriorityBadgeProps) {
  const labels: Record<string, string> = {
    low: '↓ Low',
    normal: '→ Normal',
    high: '↑ High',
    urgent: '⚡ Urgent',
  }

  const colors: Record<string, string> = {
    low: 'bg-slate-500/20 text-slate-400',
    normal: 'bg-blue-500/20 text-blue-400',
    high: 'bg-yellow-500/20 text-yellow-400',
    urgent: 'bg-red-500/20 text-red-400 animate-pulse',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        colors[priority] || colors.normal,
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-xs',
      )}
    >
      {labels[priority] || priority}
    </span>
  )
}
