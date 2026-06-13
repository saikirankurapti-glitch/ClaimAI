// Register Page
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Stethoscope } from 'lucide-react'
import api from '@/lib/api'

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'At least 8 characters'),
  first_name: z.string().min(2, 'Required'),
  last_name: z.string().min(2, 'Required'),
  phone: z.string().optional(),
})

type RegisterForm = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) })

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true)
    try {
      await api.post('/auth/register', data)
      toast.success('Account created! Please log in.')
      navigate('/login')
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <p className="text-xl font-bold gradient-text">ClaimAI</p>
        </div>
        <h2 className="text-2xl font-bold">Create Account</h2>
        <p className="text-muted-foreground mt-1">Request access to the platform</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5">First Name</label>
              <input {...register('first_name')} className="w-full px-4 py-2.5 bg-muted border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
              {errors.first_name && <p className="text-xs text-red-400 mt-1">{errors.first_name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Last Name</label>
              <input {...register('last_name')} className="w-full px-4 py-2.5 bg-muted border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
              {errors.last_name && <p className="text-xs text-red-400 mt-1">{errors.last_name.message}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Email</label>
            <input {...register('email')} type="email" className="w-full px-4 py-2.5 bg-muted border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
            {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Password</label>
            <input {...register('password')} type="password" className="w-full px-4 py-2.5 bg-muted border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
            {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold rounded-xl hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-60">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-sm text-muted-foreground mt-4">
          Already have an account?{' '}<Link to="/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
