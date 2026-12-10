'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter, usePathname } from 'next/navigation'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/login')
        return
      }

      // Buscamos el perfil y su rol
      const { data: perfil } = await supabase
        .from('profiles')
        .select('rol, fecha_vencimiento_suscripcion')
        .eq('id', session.user.id)
        .single()

      // 1. Validar que el rol exista
      if (!perfil) {
        await supabase.auth.signOut()
        router.push('/login')
        return
      }

      // 2. Validar Expiración de Suscripción (Solo si no es el dueño)
      if (perfil.rol !== 'dueño' && perfil.fecha_vencimiento_suscripcion) {
        const vencimiento = new Date(perfil.fecha_vencimiento_suscripcion)
        if (vencimiento < new Date()) {
          // Si la fecha de hoy es mayor a la de vencimiento, lo mandamos a una pantalla de bloqueo
          router.push('/suscripcion-vencida')
          return
        }
      }

      // 3. Validar rutas protegidas
      // Si intenta entrar a /admin y no es dueño, lo pateamos al inicio
      if (pathname.startsWith('/admin') && perfil.rol !== 'dueño') {
        router.push('/')
        return
      }

      setLoading(false)
    }
    
    checkAuth()
  }, [router, pathname])

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
        <div className="text-xl font-bold text-gray-700 animate-pulse">Verificando acceso...</div>
      </div>
    )
  }

  return <>{children}</>
}