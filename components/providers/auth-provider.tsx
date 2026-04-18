'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/lib/store/auth-store'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const refreshSession = useAuthStore((state) => state.refreshSession)

  useEffect(() => {
    refreshSession()
  }, [refreshSession])

  return <>{children}</>
}
