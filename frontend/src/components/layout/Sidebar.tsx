// Sidebar navigation component
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import {
  LayoutDashboard, FileText, ClipboardCheck, Hospital, Building2,
  BarChart3, Bell, Shield, BookOpen, Settings, LogOut,
  ChevronLeft, ChevronRight, Stethoscope
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarProps {
  open: boolean
  onToggle: () => void
}

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', roles: [] },
  { label: 'Claims', icon: FileText, href: '/claims', roles: [] },
  { label: 'Review Queue', icon: ClipboardCheck, href: '/review-queue', roles: ['claims_reviewer', 'insurance_reviewer', 'super_admin'] },
  { label: 'Hospitals', icon: Hospital, href: '/hospitals', roles: ['super_admin', 'hospital_admin'] },
  { label: 'Insurance', icon: Building2, href: '/insurance', roles: ['super_admin', 'insurance_reviewer'] },
  { label: 'Analytics', icon: BarChart3, href: '/analytics', roles: [] },
  { label: 'Knowledge Base', icon: BookOpen, href: '/knowledge', roles: ['super_admin', 'hospital_admin', 'claims_reviewer'] },
  { label: 'Notifications', icon: Bell, href: '/notifications', roles: [] },
  { label: 'Audit Logs', icon: Shield, href: '/audit-logs', roles: ['super_admin', 'auditor'] },
  { label: 'Settings', icon: Settings, href: '/settings', roles: ['super_admin', 'hospital_admin'] },
]

export default function Sidebar({ open, onToggle }: SidebarProps) {
  const { user, logout, hasRole } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const visibleItems = NAV_ITEMS.filter(item =>
    item.roles.length === 0 || hasRole(...item.roles)
  )

  return (
    <aside
      className={cn(
        'relative flex flex-col bg-card border-r border-border transition-all duration-300 ease-in-out',
        open ? 'w-64' : 'w-16'
      )}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center glow">
            <Stethoscope className="w-4 h-4 text-white" />
          </div>
          {open && (
            <div className="animate-fade-in">
              <p className="font-bold text-sm gradient-text leading-none">ClaimAI</p>
              <p className="text-xs text-muted-foreground">Healthcare Platform</p>
            </div>
          )}
        </div>
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors z-10"
      >
        {open ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </button>

      {/* Navigation */}
      <nav className="flex-1 py-4 space-y-1 overflow-y-auto custom-scrollbar px-2">
        {visibleItems.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                'hover:bg-white/5 hover:text-foreground',
                isActive
                  ? 'bg-primary/10 text-primary border border-primary/20'
                  : 'text-muted-foreground'
              )
            }
          >
            <item.icon className="w-4 h-4 flex-shrink-0" />
            {open && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User profile */}
      <div className="border-t border-border p-3">
        <NavLink to="/profile" className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors mb-1">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">
              {user?.first_name?.[0] || 'U'}{user?.last_name?.[0] || ''}
            </span>
          </div>
          {open && (
            <div className="overflow-hidden animate-fade-in">
              <p className="text-sm font-medium truncate">{user?.first_name} {user?.last_name}</p>
              <p className="text-xs text-muted-foreground capitalize truncate">{user?.role?.name?.replace('_', ' ')}</p>
            </div>
          )}
        </NavLink>
        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors',
          )}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {open && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}
