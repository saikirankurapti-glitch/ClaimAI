// Claims List Page — Full DataTable with filters
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  Filter, Plus, Search, RefreshCw, Eye, ChevronLeft, ChevronRight
} from 'lucide-react'
import api from '@/lib/api'
import { ClaimStatusBadge, PriorityBadge } from '@/components/ui/ClaimStatusBadge'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ClaimListItem, PaginatedResponse } from '@/types'

const STATUS_OPTIONS = [
  'all', 'submitted', 'validating', 'human_review', 'approved',
  'denied', 'submitted_to_payer', 'escalated', 'completed'
]

const PRIORITY_OPTIONS = ['all', 'low', 'normal', 'high', 'urgent']

export default function ClaimsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [priority, setPriority] = useState('all')
  const [showFilters, setShowFilters] = useState(false)

  const { data, isLoading, refetch } = useQuery<PaginatedResponse<ClaimListItem>>({
    queryKey: ['claims', page, search, status, priority],
    queryFn: () =>
      api.get('/claims', {
        params: {
          page,
          per_page: 20,
          search: search || undefined,
          status: status === 'all' ? undefined : status,
          priority: priority === 'all' ? undefined : priority,
        },
      }).then(r => r.data),
    placeholderData: (prev) => prev,
  })

  const claims = data?.items || []
  const meta = data?.meta

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Claims Management</h1>
          <p className="text-muted-foreground mt-1">
            {meta?.total ?? 0} total claims
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/claims/new')}
            id="create-claim-btn"
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-cyan-400 hover:to-blue-500 transition-all"
          >
            <Plus className="w-4 h-4" />
            New Claim
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-card p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by claim number..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm transition-colors ${showFilters ? 'border-primary text-primary bg-primary/10' : 'border-border text-muted-foreground hover:text-foreground'}`}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-4 pt-2 border-t border-border animate-fade-in">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Status</label>
              <select
                value={status}
                onChange={e => { setStatus(e.target.value); setPage(1) }}
                className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                {STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.replace(/_/g, ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Priority</label>
              <select
                value={priority}
                onChange={e => { setPriority(e.target.value); setPage(1) }}
                className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                {PRIORITY_OPTIONS.map(p => (
                  <option key={p} value={p}>{p === 'all' ? 'All Priorities' : p.toUpperCase()}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Claims Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Claim #</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Patient</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Hospital</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Insurance</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Service Date</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Amount</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Priority</th>
                <th className="text-right px-4 py-3 text-muted-foreground font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="shimmer h-4 rounded w-24" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : claims.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16 text-muted-foreground">
                    <FileEmpty />
                    <p className="mt-2">No claims found</p>
                    <button
                      onClick={() => navigate('/claims/new')}
                      className="mt-4 px-4 py-2 bg-primary/10 text-primary rounded-lg text-sm hover:bg-primary/20 transition-colors"
                    >
                      Create first claim
                    </button>
                  </td>
                </tr>
              ) : (
                claims.map((claim) => (
                  <tr key={claim.id} className="table-row-hover cursor-pointer" onClick={() => navigate(`/claims/${claim.id}`)}>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-primary font-medium">{claim.claim_number}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-foreground">
                        {claim.patient ? `${claim.patient.first_name} ${claim.patient.last_name}` : 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-muted-foreground">{claim.hospital?.name || 'N/A'}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-muted-foreground">{claim.insurance_company?.name || 'N/A'}</span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{formatDate(claim.service_date)}</td>
                    <td className="px-4 py-3.5 font-medium">{formatCurrency(claim.total_amount)}</td>
                    <td className="px-4 py-3.5">
                      <ClaimStatusBadge status={claim.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge priority={claim.priority} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={(e) => { e.stopPropagation(); navigate(`/claims/${claim.id}`) }}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.total_pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, meta.total)} of {meta.total}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-40 text-muted-foreground"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm px-2">{page} / {meta.total_pages}</span>
              <button
                onClick={() => setPage(p => Math.min(meta.total_pages, p + 1))}
                disabled={page === meta.total_pages}
                className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-40 text-muted-foreground"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function FileEmpty() {
  return (
    <div className="flex justify-center">
      <svg className="w-12 h-12 text-muted-foreground/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    </div>
  )
}
