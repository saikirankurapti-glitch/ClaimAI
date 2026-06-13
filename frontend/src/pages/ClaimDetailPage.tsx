// Claim Detail Page — Full workflow view with AI results
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  ArrowLeft, CheckCircle, AlertTriangle,
  FileText, Bot, User, Clock
} from 'lucide-react'
import api from '@/lib/api'
import { ClaimStatusBadge, PriorityBadge } from '@/components/ui/ClaimStatusBadge'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import type { Claim } from '@/types'

function WorkflowTimeline({ steps }: { steps: Claim['status_history'] }) {
  return (
    <div className="space-y-3">
      {steps.map((step, i) => (
        <div key={step.id} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${
              step.status.includes('completed') || step.status === 'approved' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
              step.status === 'denied' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
              step.status === 'human_review' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
              'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            }`}>
              {step.changed_by_agent ? '🤖' : '👤'}
            </div>
            {i < steps.length - 1 && <div className="w-px h-4 bg-border mt-1" />}
          </div>
          <div className="flex-1 pb-3">
            <div className="flex items-center gap-2">
              <ClaimStatusBadge status={step.status} size="sm" />
              {step.changed_by_agent && (
                <span className="text-xs text-muted-foreground">by {step.changed_by_agent}</span>
              )}
            </div>
            {step.reason && (
              <p className="text-xs text-muted-foreground mt-1">{step.reason}</p>
            )}
            <p className="text-xs text-muted-foreground/60 mt-0.5">{formatDateTime(step.created_at)}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

function AIResultCard({ title, result, icon }: { title: string; result: Record<string, unknown> | null | undefined; icon: string }) {
  if (!result) return null

  const isPassed = result.is_valid || result.passed || result.is_compliant

  return (
    <div className={`glass-card p-4 border ${isPassed ? 'border-green-500/20' : 'border-yellow-500/20'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="font-medium text-sm">{title}</span>
        </div>
        {isPassed ? (
          <span className="flex items-center gap-1 text-green-400 text-xs">
            <CheckCircle className="w-3.5 h-3.5" /> Passed
          </span>
        ) : (
          <span className="flex items-center gap-1 text-yellow-400 text-xs">
            <AlertTriangle className="w-3.5 h-3.5" /> Review Needed
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{result.summary as string || 'Analysis complete'}</p>
      {!!result.confidence_score && (
        <div className="mt-2">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Confidence</span>
            <span>{Math.round((result.confidence_score as number) * 100)}%</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full">
            <div
              className="h-1.5 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
              style={{ width: `${(result.confidence_score as number) * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: claim, isLoading } = useQuery<Claim>({
    queryKey: ['claim', id],
    queryFn: () => api.get(`/claims/${id}`).then(r => r.data),
    enabled: !!id,
    refetchInterval: (query) => {
      const currentClaim = query.state.data as Claim | undefined
      return currentClaim?.status && ['validating', 'payer_review', 'coding_review'].includes(currentClaim.status) ? 5000 : false
    },
  })

  const runWorkflow = useMutation({
    mutationFn: () => api.post(`/claims/${id}/submit-workflow`),
    onSuccess: () => {
      toast.success('AI workflow started! Processing claim...')
      queryClient.invalidateQueries({ queryKey: ['claim', id] })
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to start workflow')
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="shimmer h-8 w-64 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="shimmer h-40 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!claim) {
    return <div className="text-center py-16 text-muted-foreground">Claim not found</div>
  }

  const canRunWorkflow = !claim.langgraph_thread_id && claim.status === 'submitted'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/claims')}
            className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold font-mono">{claim.claim_number}</h1>
              <ClaimStatusBadge status={claim.status} size="lg" />
              <PriorityBadge priority={claim.priority} />
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Submitted {formatDateTime(claim.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {canRunWorkflow && (
            <button
              onClick={() => runWorkflow.mutate()}
              disabled={runWorkflow.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-cyan-400 hover:to-blue-500 transition-all disabled:opacity-60"
            >
              <Bot className="w-4 h-4" />
              {runWorkflow.isPending ? 'Starting...' : 'Run AI Workflow'}
            </button>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Claim Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Patient & Insurance */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <User className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Patient Information</h3>
              </div>
              <div className="space-y-2.5 text-sm">
                <InfoRow label="Name" value={`${claim.patient?.first_name || ''} ${claim.patient?.last_name || ''}`} />
                <InfoRow label="DOB" value={claim.patient?.date_of_birth ? formatDate(claim.patient.date_of_birth) : 'N/A'} />
                <InfoRow label="Gender" value={claim.patient?.gender || 'N/A'} />
                <InfoRow label="Member ID" value={claim.patient?.insurance_member_id || 'N/A'} />
                <InfoRow label="Group #" value={claim.patient?.insurance_group_number || 'N/A'} />
              </div>
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Claim Details</h3>
              </div>
              <div className="space-y-2.5 text-sm">
                <InfoRow label="Hospital" value={claim.hospital?.name || 'N/A'} />
                <InfoRow label="Insurance" value={claim.insurance_company?.name || 'N/A'} />
                <InfoRow label="Service Date" value={formatDate(claim.service_date)} />
                <InfoRow label="Discharge" value={claim.discharge_date ? formatDate(claim.discharge_date) : 'N/A'} />
                <InfoRow label="Total Amount" value={formatCurrency(claim.total_amount)} />
              </div>
            </div>
          </div>

          {/* Codes */}
          <div className="glass-card p-5">
            <h3 className="font-semibold text-sm mb-4">Medical Codes</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-2">Diagnosis (ICD-10)</p>
                <div className="flex flex-wrap gap-1.5">
                  {(claim.diagnosis_codes || []).map((code) => (
                    <span key={code} className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded text-xs font-mono border border-blue-500/20">
                      {code}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-2">Procedures (CPT/HCPCS)</p>
                <div className="flex flex-wrap gap-1.5">
                  {(claim.procedure_codes || []).map((code) => (
                    <span key={code} className="px-2 py-0.5 bg-purple-500/10 text-purple-400 rounded text-xs font-mono border border-purple-500/20">
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {claim.modifiers && claim.modifiers.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-muted-foreground mb-2">Modifiers</p>
                <div className="flex flex-wrap gap-1.5">
                  {claim.modifiers.map((mod) => (
                    <span key={mod} className="px-2 py-0.5 bg-yellow-500/10 text-yellow-400 rounded text-xs font-mono border border-yellow-500/20">
                      {mod}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Results */}
          {(claim.ai_validation_result || claim.ai_payer_result || claim.ai_coding_result) && (
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Bot className="w-4 h-4 text-primary" />
                AI Analysis Results
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <AIResultCard title="Validation" result={claim.ai_validation_result} icon="🔍" />
                <AIResultCard title="Payer Rules" result={claim.ai_payer_result} icon="📋" />
                <AIResultCard title="Coding Compliance" result={claim.ai_coding_result} icon="🏥" />
              </div>
            </div>
          )}

          {/* Documents */}
          {claim.documents && claim.documents.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="font-semibold text-sm mb-4">Attached Documents ({claim.documents.length})</h3>
              <div className="space-y-2">
                {claim.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{doc.file_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{doc.document_type?.replace('_', ' ')} • OCR: {doc.ocr_status}</p>
                      </div>
                    </div>
                    {doc.google_drive_url && (
                      <a href={doc.google_drive_url} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline">
                        View
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Timeline & Status */}
        <div className="space-y-6">
          {/* Financial Summary */}
          <div className="glass-card p-5">
            <h3 className="font-semibold text-sm mb-4">Financial Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Submitted</span>
                <span className="font-semibold">{formatCurrency(claim.total_amount)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Approved</span>
                <span className="font-semibold text-green-400">{formatCurrency(claim.approved_amount)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Denied</span>
                <span className="font-semibold text-red-400">{formatCurrency(claim.denied_amount)}</span>
              </div>
              {claim.approved_amount && claim.total_amount && (
                <div className="pt-2 border-t border-border">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Recovery Rate</span>
                    <span>{Math.round((Number(claim.approved_amount) / Number(claim.total_amount)) * 100)}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full">
                    <div
                      className="h-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
                      style={{ width: `${(Number(claim.approved_amount) / Number(claim.total_amount)) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Status Timeline */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-sm">Status History</h3>
            </div>
            {claim.status_history && claim.status_history.length > 0 ? (
              <WorkflowTimeline steps={claim.status_history} />
            ) : (
              <p className="text-xs text-muted-foreground">No status history yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right max-w-[60%] truncate" title={value}>{value}</span>
    </div>
  )
}
