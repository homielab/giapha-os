'use client'

import { createContext, ReactNode, useContext, useMemo } from 'react'

import { Profile } from '@/core/types'

/** The signed-in account, as the header shows it. */
interface User {
  id: string
  email?: string | null
}

interface UserState {
  user: User | null
  profile: Profile | null
  isAdmin: boolean
  isEditor: boolean
}

const UserContext = createContext<UserState | undefined>(undefined)

export function UserProvider({
  children,
  user,
  profile
}: {
  children: ReactNode
  user: User | null
  profile: Profile | null
}) {
  const isActive = profile?.is_active === true
  const isAdmin = isActive && profile?.role === 'admin'
  const isEditor = isActive && (profile?.role === 'editor' || isAdmin)

  const value = useMemo(
    () => ({ user, profile, isAdmin, isEditor }),
    [user, profile, isAdmin, isEditor]
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
