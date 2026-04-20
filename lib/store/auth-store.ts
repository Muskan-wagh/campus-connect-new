'use client'

import { createClient } from '@/lib/supabase/client'
import { User, AuthError } from '@supabase/supabase-js'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Tables } from '@/types/database'

type Profile = Tables<'profiles'>

interface SignUpData {
  fullName: string
  role?: 'student' | 'lead' | 'admin'
  department?: string
  yearOfStudy?: string
}

interface AuthState {
  user: User | null
  profile: Profile | null
  isLoading: boolean
  isAuthenticated: boolean
  setUser: (user: User | null) => void
  setProfile: (profile: Profile | null) => void
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>
  signUp: (email: string, password: string, signUpData: SignUpData) => Promise<{ error: AuthError | null }>
  signOut: () => Promise<void>
  fetchProfile: () => Promise<void>
  refreshSession: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      isLoading: true,
      isAuthenticated: false,

      setUser: (user) => {
        set({ user, isAuthenticated: !!user, isLoading: false })
      },

      setProfile: (profile) => {
        set({ profile })
      },

      signIn: async (email, password) => {
        const supabase = createClient()
        const { error, data } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        
        if (!error && data.user) {
          set({ user: data.user, isAuthenticated: true })
          // Fetch profile after sign in
          await get().fetchProfile()
        }
        
        return { error }
      },

      signUp: async (email, password, signUpData) => {
        const supabase = createClient()
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: signUpData.fullName,
              role: signUpData.role || 'student',
              department: signUpData.department || '',
              year_of_study: signUpData.yearOfStudy ? parseInt(signUpData.yearOfStudy) : null,
            },
          },
        })

        if (!error && data.user) {
          set({ user: data.user, isAuthenticated: true })
          await get().fetchProfile()
        }

        return { error }
      },

      signOut: async () => {
        const supabase = createClient()
        await supabase.auth.signOut()
        set({ user: null, profile: null, isAuthenticated: false })
      },

      fetchProfile: async () => {
        const { user } = get()
        if (!user) return

        const supabase = createClient()
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (!error && data) {
          set({ profile: data as Profile })
        }
      },

      refreshSession: async () => {
        const supabase = createClient()
        const { data } = await supabase.auth.getSession()
        
        if (data.session) {
          set({ user: data.session.user, isAuthenticated: true })
          await get().fetchProfile()
        } else {
          set({ user: null, profile: null, isAuthenticated: false })
        }
        
        set({ isLoading: false })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, profile: state.profile, isAuthenticated: state.isAuthenticated }),
    }
  )
)
