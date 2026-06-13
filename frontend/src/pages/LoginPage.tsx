// Login Page — Premium healthcare dark design
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Eye, EyeOff, Stethoscope, Loader2 } from 'lucide-react'
import api from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Password required'),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { setUser, setTokens } = useAuthStore()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginForm) => {
    setLoading(true)
    try {
      const resp = await api.post('/auth/login', data)
      const { access_token, refresh_token, user } = resp.data
      setTokens(access_token, refresh_token)
      setUser(user)
      toast.success(`Welcome back, ${user.first_name}!`)
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Login failed. Check your credentials.'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col w-1/2 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 relative overflow-hidden p-12">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center glow">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-2xl font-bold gradient-text">ClaimAI</p>
            <p className="text-xs text-muted-foreground">Healthcare Claims Platform</p>
          </div>
        </div>

        {/* Hero text */}
        <div className="flex-1 flex flex-col justify-center relative z-10">
          <h1 className="text-5xl font-bold leading-tight">
            AI-Powered
            <br />
            <span className="gradient-text">Claims Processing</span>
            <br />
            Platform
          </h1>
          <p className="mt-6 text-muted-foreground text-lg leading-relaxed max-w-md">
            Automate your entire claims lifecycle with intelligent AI agents.
            From intake to settlement — faster, smarter, and more accurate.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4">
            {[
              { label: '8 AI Agents', desc: 'Fully automated' },
              { label: '98% Accuracy', desc: 'Code compliance' },
              { label: '3x Faster', desc: 'Than manual review' },
              { label: 'HIPAA Ready', desc: 'Secure & compliant' },
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-4">
                <p className="text-xl font-bold text-primary">{stat.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{stat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center px-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <p className="text-xl font-bold gradient-text">ClaimAI</p>
          </div>

          <h2 className="text-3xl font-bold">Sign In</h2>
          <p className="text-muted-foreground mt-2">
            Access your claims management dashboard
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <label className="block text-sm font-medium mb-2">Email Address</label>
              <input
                {...register('email')}
                type="email"
                id="login-email"
                placeholder="doctor@hospital.com"
                className="w-full px-4 py-3 bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
              />
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  id="login-password"
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-end">
              <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              id="login-submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-60 flex items-center justify-center gap-2 glow"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Need access?{' '}
            <Link to="/register" className="text-primary hover:underline font-medium">
              Request account
            </Link>
          </p>

          <div className="mt-8 p-4 glass-card rounded-xl">
            <p className="text-xs text-muted-foreground text-center">Demo credentials</p>
            <p className="text-xs text-center mt-1">
              <span className="text-foreground font-mono">admin@claims.ai</span>
              {' / '}
              <span className="text-foreground font-mono">Admin@123456</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
