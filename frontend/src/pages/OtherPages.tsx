// Remaining Pages — Hospital, Insurance, Notifications, Audit, Knowledge, Settings, Register, Forgot, Landing, Profile
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Hospital, Building2, Bell, Shield, BookOpen, Settings, Loader2, Plus } from 'lucide-react'
import api from '@/lib/api'
import { formatDateTime, formatDate } from '@/lib/utils'
import type { Hospital as HospitalType, InsuranceCompany, Notification, AuditLog, KnowledgeDocument } from '@/types'

// =============================================
// Hospital Management Page
// =============================================
export function HospitalManagementPage() {
  const [showForm, setShowForm] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['hospitals'],
    queryFn: () => api.get('/hospitals?per_page=100').then(r => r.data),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const createMutation = useMutation({
    mutationFn: (data: unknown) => api.post('/hospitals', data),
    onSuccess: () => {
      toast.success('Hospital created successfully')
      queryClient.invalidateQueries({ queryKey: ['hospitals'] })
      setShowForm(false)
      reset()
    },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to create hospital'),
  })

  const hospitals: HospitalType[] = data?.items || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Hospital className="w-6 h-6 text-primary" />
            Hospital Management
          </h1>
          <p className="text-muted-foreground mt-1">{hospitals.length} hospitals registered</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:opacity-90 transition-all">
          <Plus className="w-4 h-4" /> Add Hospital
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="glass-card p-6 space-y-4 animate-fade-in">
          <h2 className="font-semibold">New Hospital</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { name: 'name', label: 'Hospital Name', required: true },
              { name: 'npi_number', label: 'NPI Number' },
              { name: 'tax_id', label: 'Tax ID' },
              { name: 'phone', label: 'Phone' },
              { name: 'email', label: 'Email' },
              { name: 'contact_person', label: 'Contact Person' },
            ].map(field => (
              <div key={field.name}>
                <label className="block text-sm font-medium mb-1.5">{field.label}{field.required ? ' *' : ''}</label>
                <input {...register(field.name, { required: field.required ? `${field.label} is required` : false })}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
                {errors[field.name] && <p className="text-xs text-red-400 mt-1">{errors[field.name]?.message as string}</p>}
              </div>
            ))}
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1.5">Address</label>
              <input {...register('address')}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">Cancel</button>
            <button type="submit" disabled={createMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg disabled:opacity-60">
              {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Hospital
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="shimmer h-40 rounded-xl" />
        )) : hospitals.map(hospital => (
          <div key={hospital.id} className="glass-card p-5 hover:border-primary/30 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <Hospital className="w-5 h-5 text-white" />
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${hospital.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {hospital.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <h3 className="font-semibold">{hospital.name}</h3>
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              {hospital.npi_number && <p>NPI: {hospital.npi_number}</p>}
              {hospital.phone && <p>📞 {hospital.phone}</p>}
              {hospital.email && <p>✉️ {hospital.email}</p>}
              {hospital.contact_person && <p>👤 {hospital.contact_person}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// =============================================
// Insurance Management Page
// =============================================
export function InsuranceManagementPage() {
  const [showForm, setShowForm] = useState(false)
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['insurance'],
    queryFn: () => api.get('/insurance-companies?per_page=100').then(r => r.data),
  })
  const { register, handleSubmit, reset } = useForm()
  const createMutation = useMutation({
    mutationFn: (d: unknown) => api.post('/insurance-companies', d),
    onSuccess: () => { toast.success('Insurance company created'); queryClient.invalidateQueries({ queryKey: ['insurance'] }); setShowForm(false); reset() },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed'),
  })
  const companies: InsuranceCompany[] = data?.items || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <Building2 className="w-6 h-6 text-primary" />
          Insurance Companies
        </h1>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:opacity-90">
          <Plus className="w-4 h-4" /> Add Company
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="glass-card p-6 space-y-4 animate-fade-in">
          <h2 className="font-semibold">New Insurance Company</h2>
          <div className="grid grid-cols-2 gap-4">
            {['name', 'payer_id', 'phone', 'email', 'contact_person', 'claims_submission_url'].map(field => (
              <div key={field}>
                <label className="block text-sm font-medium mb-1.5 capitalize">{field.replace(/_/g, ' ')}</label>
                <input {...register(field, { required: field === 'name' })}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
              </div>
            ))}
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1.5">Google Chat Webhook URL</label>
              <input {...register('google_chat_webhook')}
                placeholder="https://chat.googleapis.com/..."
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-muted-foreground">Cancel</button>
            <button type="submit" disabled={createMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm rounded-lg disabled:opacity-60">
              {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Create
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="shimmer h-40 rounded-xl" />)
          : companies.map(company => (
            <div key={company.id} className="glass-card p-5 hover:border-primary/30 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${company.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {company.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <h3 className="font-semibold">{company.name}</h3>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                {company.payer_id && <p>Payer ID: {company.payer_id}</p>}
                {company.phone && <p>📞 {company.phone}</p>}
                {company.email && <p>✉️ {company.email}</p>}
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}

// =============================================
// Notifications Page
// =============================================
export function NotificationsPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications?per_page=50').then(r => r.data),
  })
  const markRead = useMutation({
    mutationFn: (id: string) => api.put(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
  const markAllRead = useMutation({
    mutationFn: () => api.put('/notifications/mark-all-read'),
    onSuccess: () => { toast.success('All marked as read'); queryClient.invalidateQueries({ queryKey: ['notifications'] }) },
  })
  const notifications: Notification[] = data?.items || []
  const typeColors: Record<string, string> = {
    info: 'text-blue-400 bg-blue-500/10', warning: 'text-yellow-400 bg-yellow-500/10',
    error: 'text-red-400 bg-red-500/10', success: 'text-green-400 bg-green-500/10',
    escalation: 'text-orange-400 bg-orange-500/10',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3"><Bell className="w-6 h-6 text-primary" /> Notifications</h1>
        <button onClick={() => markAllRead.mutate()} className="text-sm text-primary hover:underline">Mark all read</button>
      </div>
      <div className="space-y-2">
        {isLoading ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="shimmer h-16 rounded-xl" />) :
          notifications.length === 0 ? (
            <div className="text-center py-16 glass-card text-muted-foreground">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No notifications</p>
            </div>
          ) : notifications.map(n => (
            <div key={n.id}
              onClick={() => !n.is_read && markRead.mutate(n.id)}
              className={`glass-card p-4 cursor-pointer transition-all ${!n.is_read ? 'border-primary/20 hover:border-primary/40' : 'opacity-60'}`}>
              <div className="flex items-start gap-3">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${typeColors[n.type] || typeColors.info}`}>{n.type}</span>
                <div className="flex-1">
                  <p className={`text-sm font-medium ${!n.is_read ? 'text-foreground' : 'text-muted-foreground'}`}>{n.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">{formatDateTime(n.created_at)}</p>
                </div>
                {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}

// =============================================
// Audit Logs Page
// =============================================
export function AuditLogsPage() {
  const [page] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page],
    queryFn: () => api.get(`/audit-logs?page=${page}&per_page=50`).then(r => r.data),
  })
  const logs: AuditLog[] = data?.items || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-3"><Shield className="w-6 h-6 text-primary" /> Audit Logs</h1>
      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            {['Timestamp', 'Action', 'Resource', 'Resource ID', 'IP'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium">{h}</th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-border/50">
            {isLoading ? Array.from({ length: 10 }).map((_, i) => (
              <tr key={i}>{Array.from({ length: 5 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="shimmer h-4 rounded w-24" /></td>)}</tr>
            )) : logs.map(log => (
              <tr key={log.id} className="hover:bg-white/5">
                <td className="px-4 py-3 text-muted-foreground text-xs">{formatDateTime(log.created_at)}</td>
                <td className="px-4 py-3"><span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{log.action}</span></td>
                <td className="px-4 py-3 text-muted-foreground">{log.resource_type || '-'}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.resource_id ? log.resource_id.slice(0, 8) + '...' : '-'}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{log.ip_address || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// =============================================
// Knowledge Base Page
// =============================================
export function KnowledgeBasePage() {
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{ title: string; score: number; chunk_text: string }[]>([])
  const [uploading, setUploading] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['knowledge'],
    queryFn: () => api.get('/knowledge?per_page=50').then(r => r.data),
  })

  const indexMutation = useMutation({
    mutationFn: (id: string) => api.post(`/knowledge/${id}/index`),
    onSuccess: () => { toast.success('Document indexed'); queryClient.invalidateQueries({ queryKey: ['knowledge'] }) },
    onError: () => toast.error('Indexing failed'),
  })

  const docs: KnowledgeDocument[] = data?.items || []

  const handleSearch = async () => {
    if (searchQuery.length < 3) return
    try {
      const resp = await api.get(`/knowledge/search?q=${encodeURIComponent(searchQuery)}&limit=5`)
      setSearchResults(resp.data.results)
    } catch { toast.error('Search failed') }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('title', file.name.replace(/\.[^.]+$/, ''))
    fd.append('document_type', 'payer_rules')
    try {
      await api.post('/knowledge/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Document uploaded')
      queryClient.invalidateQueries({ queryKey: ['knowledge'] })
    } catch { toast.error('Upload failed') }
    setUploading(false)
    e.target.value = ''
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3"><BookOpen className="w-6 h-6 text-primary" /> Knowledge Base</h1>
        <label className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg cursor-pointer hover:opacity-90">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Upload Document
          <input type="file" accept=".pdf,.txt,.docx" className="hidden" onChange={handleUpload} />
        </label>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="flex gap-3">
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Search knowledge base (semantic search)..."
            className="flex-1 px-4 py-2.5 bg-background border border-border rounded-lg text-sm focus:outline-none focus:border-primary" />
          <button onClick={handleSearch} className="px-4 py-2 bg-primary/10 text-primary rounded-lg text-sm hover:bg-primary/20">Search</button>
        </div>
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2">
            {searchResults.map((r, i) => (
              <div key={i} className="p-3 bg-background/50 rounded-lg border border-border/50">
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium">{r.title}</span>
                  <span className="text-xs text-primary">{Math.round(r.score * 100)}% match</span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{r.chunk_text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="shimmer h-36 rounded-xl" />) :
          docs.map(doc => (
            <div key={doc.id} className="glass-card p-5">
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded capitalize">
                  {doc.document_type.replace('_', ' ')}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded ${doc.is_indexed ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                  {doc.is_indexed ? `Indexed (${doc.chunk_count} chunks)` : 'Not indexed'}
                </span>
              </div>
              <h3 className="font-semibold text-sm">{doc.title}</h3>
              {doc.file_name && <p className="text-xs text-muted-foreground mt-1">{doc.file_name}</p>}
              <p className="text-xs text-muted-foreground mt-1">{formatDate(doc.created_at)}</p>
              {!doc.is_indexed && (
                <button onClick={() => indexMutation.mutate(doc.id)} disabled={indexMutation.isPending}
                  className="mt-3 w-full py-1.5 text-xs bg-primary/10 text-primary rounded hover:bg-primary/20 transition-colors disabled:opacity-60">
                  Index for RAG
                </button>
              )}
            </div>
          ))}
      </div>
    </div>
  )
}

// =============================================
// Settings Page
// =============================================
export function SettingsPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold flex items-center gap-3"><Settings className="w-6 h-6 text-primary" /> Settings</h1>
      <div className="glass-card p-6 space-y-4">
        <h2 className="font-semibold">System Configuration</h2>
        {[
          { label: 'Escalation Threshold (days)', value: '7', type: 'number' },
          { label: 'High Value Claim Threshold ($)', value: '10000', type: 'number' },
          { label: 'Status Polling Interval (hours)', value: '4', type: 'number' },
        ].map(setting => (
          <div key={setting.label} className="flex items-center justify-between">
            <label className="text-sm font-medium">{setting.label}</label>
            <input defaultValue={setting.value} type={setting.type}
              className="w-32 px-3 py-2 bg-background border border-border rounded-lg text-sm text-right focus:outline-none focus:border-primary" />
          </div>
        ))}
        <button className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg">
          Save Settings
        </button>
      </div>
    </div>
  )
}

// =============================================
// Profile Page
// =============================================
export function ProfilePage() {
  const { user } = { user: { first_name: '', last_name: '', email: '', role: { name: '' }, created_at: '' } }
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">My Profile</h1>
      <div className="glass-card p-6 flex items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
          <span className="text-2xl font-bold text-white">
            {(user?.first_name?.[0] || 'U')}{(user?.last_name?.[0] || '')}
          </span>
        </div>
        <div>
          <p className="text-xl font-bold">{user?.first_name} {user?.last_name}</p>
          <p className="text-muted-foreground">{user?.email}</p>
          <p className="text-sm text-primary capitalize mt-1">{user?.role?.name?.replace('_', ' ')}</p>
        </div>
      </div>
    </div>
  )
}
