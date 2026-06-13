// Analytics Page — Full analytics with multiple chart types
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts'
import { BarChart3, TrendingUp, TrendingDown } from 'lucide-react'
import api from '@/lib/api'
import { formatCurrency } from '@/lib/utils'



function StatCard({ label, value, trend, color }: {
  label: string; value: string; trend?: number; color: string
}) {
  return (
    <div className="glass-card p-4">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="text-2xl font-bold mt-1" style={{ color }}>{value}</p>
      {trend !== undefined && (
        <p className={`text-xs mt-1 flex items-center gap-1 ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {Math.abs(trend)}% vs last month
        </p>
      )}
    </div>
  )
}

export default function AnalyticsPage() {
  const { data: dashboard } = useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: () => api.get('/analytics/dashboard').then(r => r.data),
  })

  const { data: trendData } = useQuery({
    queryKey: ['claims-trend-90'],
    queryFn: () => api.get('/analytics/claims-trend?days=90').then(r => r.data),
  })

  const { data: agentPerf } = useQuery({
    queryKey: ['agent-performance'],
    queryFn: () => api.get('/analytics/agent-performance').then(r => r.data),
  })

  const { data: denialData } = useQuery({
    queryKey: ['denial-analysis'],
    queryFn: () => api.get('/analytics/denial-analysis').then(r => r.data),
  })

  const { data: revenueData } = useQuery({
    queryKey: ['revenue-analytics'],
    queryFn: () => api.get('/analytics/revenue-analytics').then(r => r.data),
  })

  const pieData = dashboard ? [
    { name: 'Approved', value: dashboard.approved_claims, color: '#22c55e' },
    { name: 'Denied', value: dashboard.denied_claims, color: '#ef4444' },
    { name: 'In Review', value: dashboard.in_review_claims, color: '#f59e0b' },
    { name: 'Pending', value: dashboard.pending_claims, color: '#06b6d4' },
  ] : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-primary" />
          Analytics & Reporting
        </h1>
        <p className="text-muted-foreground mt-1">Comprehensive claims performance metrics</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Claims" value={String(dashboard?.total_claims || 0)} color="#06b6d4" trend={5.2} />
        <StatCard label="Acceptance Rate" value={`${dashboard?.acceptance_rate || 0}%`} color="#22c55e" trend={2.1} />
        <StatCard label="Denial Rate" value={`${dashboard?.denial_rate || 0}%`} color="#ef4444" trend={-1.3} />
        <StatCard label="Avg. Processing" value={`${dashboard?.avg_processing_days || 0}d`} color="#f59e0b" />
      </div>

      {/* Revenue Overview */}
      {revenueData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-card p-5">
            <p className="text-sm text-muted-foreground">Total Billed</p>
            <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(revenueData.total_billed)}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-sm text-muted-foreground">Total Approved</p>
            <p className="text-2xl font-bold text-green-400 mt-1">{formatCurrency(revenueData.total_approved)}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-sm text-muted-foreground">Recovery Rate</p>
            <p className="text-2xl font-bold text-cyan-400 mt-1">{revenueData.recovery_rate}%</p>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h2 className="font-semibold mb-4">Claims Volume (90 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={trendData?.data || []}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
              <Legend />
              <Area type="monotone" dataKey="total" name="Total" stroke="#06b6d4" fill="url(#grad1)" />
              <Area type="monotone" dataKey="approved" name="Approved" stroke="#22c55e" fill="none" />
              <Area type="monotone" dataKey="denied" name="Denied" stroke="#ef4444" fill="none" strokeDasharray="4 4" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="glass-card p-6">
          <h2 className="font-semibold mb-4">Status Distribution</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {pieData.map(item => (
              <div key={item.name} className="flex justify-between text-sm">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Performance */}
        {agentPerf?.agents && (
          <div className="glass-card p-6">
            <h2 className="font-semibold mb-4">Agent Performance</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={agentPerf.agents}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="agent_name" tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(n) => n.split('_')[0]} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
                <Bar dataKey="success_rate" name="Success %" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Denial Reasons */}
        {denialData?.denial_reasons && (
          <div className="glass-card p-6">
            <h2 className="font-semibold mb-4">Top Denial Reasons</h2>
            <div className="space-y-3">
              {denialData.denial_reasons.slice(0, 8).map((item: { reason: string; count: number }, i: number) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground truncate max-w-[70%]" title={item.reason}>{item.reason}</span>
                    <span className="font-medium">{item.count}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full">
                    <div
                      className="h-1.5 bg-red-500/60 rounded-full"
                      style={{ width: `${(item.count / (denialData.denial_reasons[0]?.count || 1)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {denialData.denial_reasons.length === 0 && (
                <p className="text-muted-foreground text-sm text-center py-4">No denial data yet</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
