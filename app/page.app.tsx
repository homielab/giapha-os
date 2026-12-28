'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// The app has no landing page: it opens on the dashboard.
export default function Home() {
  const router = useRouter()
  useEffect(() => router.replace('/dashboard'), [router])
  return null
}
