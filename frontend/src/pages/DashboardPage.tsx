// Dashboard Page — Role-based metrics and charts
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  FileText, CheckCircle, XCircle, Clock, TrendingUp, AlertTriangle,
  DollarSign, Activity, Cpu, Shield, Layers, Users
} from 'lucide-react'
import api from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { DashboardMetrics } from '@/types'
import { useAuthStore } from '@/store/authStore'

function MetricCard({
  title, value, subtitle, icon: Icon, color, trend
}: {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  color: string
  trend?: number
}) {
  return (
    <div className="metric-card">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-muted-foreground text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold mt-2 text-foreground">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <p className={`text-xs mt-2 font-medium ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${color} opacity-80`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const [activeTab, setActiveTab] = useState<'overview' | 'workflow' | 'payers'>('overview')

  const { data: metrics, isLoading: metricsLoading } = useQuery<DashboardMetrics>({
    queryKey: ['dashboard-metrics'],
    queryFn: () => api.get('/analytics/dashboard').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: trendData } = useQuery({
    queryKey: ['claims-trend'],
    queryFn: () => api.get('/analytics/claims-trend?days=30').then(r => r.data),
  })

  const { data: agentData } = useQuery({
    queryKey: ['agent-performance'],
    queryFn: () => api.get('/analytics/agent-performance').then(r => r.data),
  })

  const { data: workflowData } = useQuery({
    queryKey: ['workflow-efficiency'],
    queryFn: () => api.get('/analytics/workflow-efficiency').then(r => r.data),
  })

  const { data: payerData } = useQuery({
    queryKey: ['payer-performance'],
    queryFn: () => api.get('/analytics/payer-performance').then(r => r.data),
  })

  const pieData = metrics ? [
    { name: 'Approved', value: metrics.approved_claims, color: '#22c55e' },
    { name: 'Denied', value: metrics.denied_claims, color: '#ef4444' },
    { name: 'Pending', value: metrics.pending_claims, color: '#06b6d4' },
    { name: 'In Review', value: metrics.in_review_claims, color: '#f59e0b' },
    { name: 'Escalated', value: metrics.escalated_claims, color: '#f43f5e' },
  ] : []

  if (metricsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="metric-card shimmer h-32" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold gradient-text">
            Welcome back, {user?.first_name} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's what's happening with your claims today
          </p>
        </div>

        {/* Premium Pill Tabs */}
        <div className="flex space-x-1 bg-white/5 p-1 rounded-xl border border-white/10 w-fit">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'overview'
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('workflow')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'workflow'
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            AI Agent Workflow
          </button>
          <button
            onClick={() => setActiveTab('payers')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'payers'
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Payer Performance
          </button>
        </div>
      </div>

      {/* Overview Tab Content */}
      {activeTab === 'overview' && (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Claims"
              value={metrics?.total_claims ?? 0}
              subtitle={`${metrics?.claims_today ?? 0} today`}
              icon={FileText}
              color="from-cyan-500 to-blue-600"
              trend={5.2}
            />
            <MetricCard
              title="Approved"
              value={metrics?.approved_claims ?? 0}
              subtitle={`${metrics?.acceptance_rate ?? 0}% rate`}
              icon={CheckCircle}
              color="from-green-500 to-emerald-600"
              trend={2.1}
            />
            <MetricCard
              title="Denied"
              value={metrics?.denied_claims ?? 0}
              subtitle={`${metrics?.denial_rate ?? 0}% rate`}
              icon={XCircle}
              color="from-red-500 to-rose-600"
              trend={-1.3}
            />
            <MetricCard
              title="Pending Review"
              value={metrics?.in_review_claims ?? 0}
              subtitle="Awaiting human review"
              icon={Clock}
              color="from-yellow-500 to-orange-500"
            />
            <MetricCard
              title="Revenue Submitted"
              value={formatCurrency(metrics?.total_amount_submitted)}
              subtitle={`${formatCurrency(metrics?.total_amount_approved)} approved`}
              icon={DollarSign}
              color="from-purple-500 to-violet-600"
            />
            <MetricCard
              title="Revenue Recovered"
              value={formatCurrency(metrics?.total_amount_approved)}
              subtitle="From approved claims"
              icon={TrendingUp}
              color="from-teal-500 to-cyan-600"
              trend={8.4}
            />
            <MetricCard
              title="Escalated Claims"
              value={metrics?.escalated_claims ?? 0}
              subtitle="Need urgent attention"
              icon={AlertTriangle}
              color="from-orange-500 to-red-500"
            />
            <MetricCard
              title="Avg. Processing"
              value={`${metrics?.avg_processing_days ?? 0}d`}
              subtitle="Average days to decision"
              icon={Activity}
              color="from-indigo-500 to-purple-600"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Claims Trend */}
            <div className="lg:col-span-2 glass-card p-6">
              <h2 className="text-lg font-semibold mb-4 text-foreground">Claims Trend (30 Days)</h2>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={trendData?.data || []}>
                  <defs>
                    <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="approvedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(d) => formatDate(d)} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="total" name="Total" stroke="#06b6d4" fill="url(#totalGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="approved" name="Approved" stroke="#22c55e" fill="url(#approvedGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="denied" name="Denied" stroke="#ef4444" fill="none" strokeWidth={2} strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Claims Distribution Pie */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4 text-foreground">Claims Distribution</h2>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-4">
                {pieData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-muted-foreground">{item.name}</span>
                    </div>
                    <span className="font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Agent Performance */}
          {agentData?.agents && agentData.agents.length > 0 && (
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4 text-foreground">AI Agent Performance Summary</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={agentData.agents}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis
                    dataKey="agent_name"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickFormatter={(name) => name.replace('_agent', '').replace('_node', '').replace('_', ' ').toUpperCase()}
                  />
                  <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar dataKey="success_rate" name="Success Rate %" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="error_rate" name="Error Rate %" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      {/* AI Agent Workflow Monitor Content */}
      {activeTab === 'workflow' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active AI Agents</p>
                <p className="text-2xl font-bold text-foreground">8 Specialized</p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-green-500/10 text-green-400">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Workflow Success</p>
                <p className="text-2xl font-bold text-foreground">94.8% Avg</p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Orchestrations</p>
                <p className="text-2xl font-bold text-foreground">192 runs</p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-orange-500/10 text-orange-400">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Execution Latency</p>
                <p className="text-2xl font-bold text-foreground">3.8s Avg</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Agent Efficiency List */}
            <div className="lg:col-span-2 glass-card p-6">
              <h2 className="text-lg font-semibold mb-4 text-foreground">Multi-Agent Pipeline Health</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-muted-foreground uppercase">
                      <th className="py-3 font-semibold">Workflow Step</th>
                      <th className="py-3 font-semibold">Agent Name</th>
                      <th className="py-3 font-semibold">Description</th>
                      <th className="py-3 font-semibold">Runs</th>
                      <th className="py-3 font-semibold">Success %</th>
                      <th className="py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-sm">
                    {workflowData?.workflow?.map((w: any) => (
                      <tr key={w.agent_name} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 font-medium text-foreground">{w.step_name}</td>
                        <td className="py-3 font-mono text-xs text-muted-foreground">{w.agent_name}</td>
                        <td className="py-3 text-muted-foreground text-xs">{w.description}</td>
                        <td className="py-3 text-foreground">{w.total_runs}</td>
                        <td className="py-3 font-semibold text-green-400">{w.success_rate}%</td>
                        <td className="py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium gap-1 ${
                            w.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${w.status === 'active' ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'}`} />
                            {w.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Agent Speed Chart */}
            <div className="glass-card p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-semibold mb-2 text-foreground">Step Execution Latency</h2>
                <p className="text-xs text-muted-foreground mb-4">Average process duration in seconds per agent step</p>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={workflowData?.workflow || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} label={{ value: 'Seconds', position: 'insideBottom', offset: -5, fill: '#64748b' }} />
                  <YAxis dataKey="step_name" type="category" tick={{ fill: '#64748b', fontSize: 10 }} width={110} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
                  <Bar dataKey="avg_time" name="Avg Latency (s)" fill="#a78bfa" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Payer Performance Content */}
      {activeTab === 'payers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {payerData?.payers?.map((p: any) => (
              <div key={p.payer_name} className="glass-card p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold text-foreground">{p.payer_name}</h3>
                  <span className="text-xs bg-white/5 border border-white/10 px-2 py-1 rounded text-muted-foreground font-mono">
                    ID: {p.payer_name === 'Aetna Health' ? 'AE002' : 'MC001'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Claims</p>
                    <p className="text-xl font-semibold text-foreground">{p.total_claims}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Approval Rate</p>
                    <p className="text-xl font-semibold text-green-400">{100 - p.denial_rate}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Billed Amount</p>
                    <p className="text-base font-medium text-foreground">{formatCurrency(p.total_billed)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Approved Amount</p>
                    <p className="text-base font-semibold text-cyan-400">{formatCurrency(p.total_approved)}</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/5 flex justify-between text-xs text-muted-foreground">
                  <span>Avg Decision Cycle: <strong>{p.avg_processing_days} days</strong></span>
                  <span className={p.denial_rate > 30 ? 'text-red-400 font-medium' : 'text-green-400 font-medium'}>
                    Denial Rate: {p.denial_rate}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4 text-foreground">Revenue & Acceptance Summary By Insurance Company</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={payerData?.payers || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="payer_name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                  formatter={(val: number) => typeof val === 'number' ? formatCurrency(val) : val}
                />
                <Legend />
                <Bar dataKey="total_billed" name="Total Billed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="total_approved" name="Total Approved" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}

