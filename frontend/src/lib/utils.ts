// Utility functions
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null) return '$0.00'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return 'N/A'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(dateStr: string | undefined | null): string {
  if (!dateStr) return 'N/A'
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    submitted: 'badge-submitted',
    validating: 'badge-validating',
    validated: 'badge-validating',
    payer_review: 'badge-validating',
    coding_review: 'badge-validating',
    human_review: 'badge-human_review',
    approved: 'badge-approved',
    denied: 'badge-denied',
    submitted_to_payer: 'badge-submitted_to_payer',
    tracking: 'badge-tracking',
    escalated: 'badge-escalated',
    completed: 'badge-completed',
    cancelled: 'badge-denied',
  }
  return colors[status] || 'badge-submitted'
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'priority-low',
    normal: 'priority-normal',
    high: 'priority-high',
    urgent: 'priority-urgent',
  }
  return colors[priority] || 'priority-normal'
}

export function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function getWorkflowStepIcon(step: string): string {
  const icons: Record<string, string> = {
    'Claim Validation': '🔍',
    'Payer Rules Check': '📋',
    'Coding Compliance': '🏥',
    'Human Review': '👤',
    'Claim Submission': '📤',
    'Status Tracking': '📊',
    'Escalation Check': '⚠️',
    'Analytics Update': '📈',
  }
  return icons[step] || '⚙️'
}

export function truncateText(text: string, maxLength: number = 50): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}
