// Human Review Queue Page — Claims needing human decision
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ClipboardCheck, CheckCircle, XCircle, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react'
import api from '@/lib/api'
import { ClaimStatusBadge, PriorityBadge } from '@/components/ui/ClaimStatusBadge'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ClaimListItem, PaginatedResponse } from '@/types'

function ReviewPanel({ claim, onDecision }: {
  claim: ClaimListItem
  onDecision: (claimId: string, decision: string, reason: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [decision, setDecision] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!decision || !reason) {
      toast.error('Please select a decision and provide a reason')
      return
    }
    setSubmitting(true)
    await onDecision(claim.id, decision, reason)
    setSubmitting(false)
  }

  return (
    <div className="glass-card overflow-hidden">
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-primary">{claim.claim_number}</span>
              <ClaimStatusBadge status={claim.status} size="sm" />
              <PriorityBadge priority={claim.priority} size="sm" />
            </div>
            <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
              <span>{claim.patient ? `${claim.patient.first_name} ${claim.patient.last_name}` : 'N/A'}</span>
              <span>{claim.hospital?.name}</span>
              <span>{formatDate(claim.service_date)}</span>
              <span className="font-medium text-foreground">{formatCurrency(claim.total_amount)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border p-4 space-y-4 animate-fade-in">
          <div>
            <p className="text-xs text-muted-foreground mb-2">Review Decision</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: 'approved', label: 'Approve', icon: CheckCircle, color: 'border-green-500/50 text-green-400 bg-green-500/10' },
                { value: 'rejected', label: 'Reject', icon: XCircle, color: 'border-red-500/50 text-red-400 bg-red-500/10' },
                { value: 'clarification_requested', label: 'Request Info', icon: HelpCircle, color: 'border-yellow-500/50 text-yellow-400 bg-yellow-500/10' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDecision(opt.value)}
                  className={`flex flex-col items-center gap-2 p-3 border-2 rounded-xl transition-all text-sm font-medium ${
                    decision === opt.value ? opt.color + ' border-opacity-100' : 'border-border text-muted-foreground hover:border-primary/30'
                  }`}
                >
                  <opt.icon className="w-5 h-5" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Decision Reason *</label>
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              rows={3}
              placeholder="Explain the reason for your decision..."
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSubmit}
              disabled={!decision || !reason || submitting}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-cyan-400 hover:to-blue-500 transition-all disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Decision'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function HumanReviewPage() {
  const queryClient = useQueryClient()
  const [page] = useState(1)

  const { data, isLoading, refetch } = useQuery<PaginatedResponse<ClaimListItem>>({
    queryKey: ['review-queue', page],
    queryFn: () => api.get('/claims/human-review-queue', { params: { page, per_page: 10 } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const submitDecision = async (claimId: string, decision: string, reason: string) => {
    try {
      await api.post(`/claims/${claimId}/review-decision`, { decision, reason })
      toast.success('Review decision submitted')
      queryClient.invalidateQueries({ queryKey: ['review-queue'] })
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to submit decision')
    }
  }

  const claims = data?.items || []
  const meta = data?.meta

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <ClipboardCheck className="w-6 h-6 text-primary" />
            Human Review Queue
          </h1>
          <p className="text-muted-foreground mt-1">
            {meta?.total ?? 0} claims awaiting your review
          </p>
        </div>
        <button onClick={() => refetch()} className="px-4 py-2 bg-muted text-sm rounded-lg hover:bg-muted/80 transition-colors">
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="shimmer h-24 rounded-xl" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <div className="text-center py-16 glass-card">
          <ClipboardCheck className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground font-medium">No claims in review queue</p>
          <p className="text-sm text-muted-foreground mt-1">All claims have been reviewed!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => (
            <ReviewPanel key={claim.id} claim={claim} onDecision={submitDecision} />
          ))}
        </div>
      )}
    </div>
  )
}
