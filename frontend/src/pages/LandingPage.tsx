// Landing Page — Marketing/Hero
import { Link } from 'react-router-dom'
import { Stethoscope, Bot, Shield, BarChart3, CheckCircle, Zap } from 'lucide-react'

const FEATURES = [
  { icon: Bot, title: '8 Specialized AI Agents', desc: 'LangGraph-powered agents for validation, coding, payer rules, and submission' },
  { icon: Zap, title: 'Real-Time Processing', desc: 'Claims processed in minutes, not days. Automated end-to-end workflow' },
  { icon: Shield, title: 'HIPAA Compliant', desc: 'Secure, audit-logged, and fully compliant with healthcare regulations' },
  { icon: BarChart3, title: 'Advanced Analytics', desc: 'Real-time dashboards with denial analysis, revenue metrics, and trends' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg gradient-text">ClaimAI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign In</Link>
          <Link to="/register" className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:opacity-90">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />

        <div className="max-w-6xl mx-auto px-6 py-24 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-full text-sm text-primary mb-6">
            <Zap className="w-3.5 h-3.5" />
            Powered by LangGraph + Groq AI
          </div>
          <h1 className="text-5xl md:text-7xl font-bold leading-tight">
            AI-Powered
            <br />
            <span className="gradient-text">Healthcare Claims</span>
            <br />
            Platform
          </h1>
          <p className="mt-6 text-xl text-muted-foreground max-w-2xl mx-auto">
            Automate your entire claims lifecycle with 8 intelligent AI agents.
            From intake to settlement — faster, smarter, more accurate.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link to="/register"
              className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-lg font-semibold rounded-xl hover:opacity-90 transition-all glow">
              Start Processing Claims
            </Link>
            <Link to="/login" className="px-8 py-4 border border-border text-foreground rounded-xl hover:bg-white/5 transition-all">
              Sign In
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16">
            {[
              { value: '98%', label: 'Coding Accuracy' },
              { value: '3x', label: 'Faster Processing' },
              { value: '8', label: 'AI Agents' },
              { value: '< 5min', label: 'Avg. Workflow Time' },
            ].map(stat => (
              <div key={stat.label} className="glass-card p-4">
                <p className="text-2xl font-bold gradient-text">{stat.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">
          Everything you need to
          <span className="gradient-text"> automate claims</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="glass-card p-6 flex gap-4 hover:border-primary/30 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="text-muted-foreground text-sm mt-1">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="glass-card p-10 border border-primary/20">
          <h2 className="text-3xl font-bold">Ready to transform your claims process?</h2>
          <p className="text-muted-foreground mt-3">Join hospitals and insurance companies automating their workflows</p>
          <Link to="/register"
            className="inline-flex items-center gap-2 mt-6 px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold rounded-xl hover:opacity-90 glow">
            <CheckCircle className="w-5 h-5" />
            Get Started Free
          </Link>
        </div>
      </div>
    </div>
  )
}
