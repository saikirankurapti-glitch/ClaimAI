// Dashboard Page — Role-based metrics and charts
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { FileText, CheckCircle, XCircle, Clock, TrendingUp, AlertTriangle, DollarSign, Activity } from 'lucide-react'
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
      <div>
        <h1 className="text-2xl font-bold gradient-text">
          Welcome back, {user?.first_name} 👋
        </h1>
        <p className="text-muted-foreground mt-1">
          Here's what's happening with your claims today
        </p>
      </div>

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
          <h2 className="text-lg font-semibold mb-4">Claims Trend (30 Days)</h2>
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
          <h2 className="text-lg font-semibold mb-4">Claims Distribution</h2>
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
          <h2 className="text-lg font-semibold mb-4">AI Agent Performance</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={agentData.agents}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis
                dataKey="agent_name"
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickFormatter={(name) => name.replace('_agent', '').replace('_node', '')}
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
    </div>
  )
}
