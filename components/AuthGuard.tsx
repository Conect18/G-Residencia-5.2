'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        // Si no hay sesión, lo mandamos al login
        router.push('/login')
      } else {
        // Si hay sesión, lo dejamos pasar
        setLoading(false)
      }
    }
    checkAuth()
  }, [router])

  // Mientras verifica, mostramos una pantalla de carga
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
        <div className="text-xl font-bold text-gray-700 animate-pulse">Verificando acceso...</div>
        <p className="text-gray-500 mt-2 text-sm">Si no has iniciado sesión, serás redirigido.</p>
      </div>
    )
  }

  return <>{children}</>
}
