// Forgot Password Page
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { toast } from 'sonner'
import { Stethoscope } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // In a real app, call the API
    toast.success('Password reset instructions sent!')
    setSent(true)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <p className="text-xl font-bold gradient-text">ClaimAI</p>
        </div>
        <h2 className="text-2xl font-bold">Reset Password</h2>
        <p className="text-muted-foreground mt-1">Enter your email address</p>
        {!sent ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com" required
              className="w-full px-4 py-3 bg-muted border border-border rounded-xl text-sm focus:outline-none focus:border-primary" />
            <button type="submit"
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold rounded-xl hover:opacity-90">
              Send Reset Link
            </button>
          </form>
        ) : (
          <div className="mt-6 glass-card p-4 text-center">
            <p className="text-green-400">✅ Reset link sent to {email}</p>
          </div>
        )}
        <p className="text-center text-sm text-muted-foreground mt-4">
          <Link to="/login" className="text-primary hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  )
}
