// Zustand auth store
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  avatar_url?: string
  is_active: boolean
  is_verified: boolean
  last_login?: string
  created_at: string
  role?: {
    id: string
    name: string
    description?: string
    permissions: Array<{ id: string; resource: string; action: string }>
  }
  hospital_id?: string
  insurance_company_id?: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean

  setUser: (user: User) => void
  setTokens: (accessToken: string, refreshToken: string) => void
  logout: () => void
  hasRole: (...roles: string[]) => boolean
  hasPermission: (resource: string, action: string) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setUser: (user) => set({ user, isAuthenticated: true }),

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        }),

      hasRole: (...roles) => {
        const { user } = get()
        return roles.includes(user?.role?.name ?? '')
      },

      hasPermission: (resource, action) => {
        const { user } = get()
        if (!user?.role) return false
        if (user.role.name === 'super_admin') return true
        return user.role.permissions.some(
          (p) =>
            (p.resource === resource || p.resource === '*') &&
            (p.action === action || p.action === 'all')
        )
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
