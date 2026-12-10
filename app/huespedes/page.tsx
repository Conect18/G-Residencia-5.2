'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import AuthGuard from '@/components/AuthGuard' // <-- IMPORTACIÓN DEL GUARDIÁN

export default function HuespedesPage() {
  const [inquilinos, setInquilinos] = useState<any[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchInquilinos = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('inquilinos')
      .select('*')
      .eq('estado', 'activo')
      .order('apellido', { ascending: true })

    if (error) {
      console.error('Error cargando inquilinos:', error)
    } else {
      setInquilinos(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchInquilinos()
  }, [])

  const inquilinosFiltrados = inquilinos.filter((inq) => {
    const texto = busqueda.toLowerCase()
    return (
      inq.nombre.toLowerCase().includes(texto) ||
      inq.apellido.toLowerCase().includes(texto) ||
      inq.cedula.includes(texto)
    )
  })

  return (
    <AuthGuard> {/* <-- ENVOLVEMOS TODO CON EL GUARDIÁN */}
      <div className="min-h-screen bg-gray-100 p-4 md:p-6 font-sans">
        <div className="max-w-4xl mx-auto">
          
          <Link href="/" className="text-purple-600 font-bold mb-4 inline-block hover:underline">
            ← Volver al Panel
          </Link>

          <div className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-indigo-600">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Lista de Huéspedes</h1>

            <div className="relative mb-6">
              <input 
                type="text" 
                placeholder="Buscar por nombre, apellido o cédula..." 
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full p-4 pl-12 rounded-xl border border-gray-300 text-black focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <span className="absolute left-4 top-4 text-xl text-gray-400">🔍</span>
            </div>

            {loading ? (
              <div className="text-center py-10 text-gray-500">Cargando inquilinos...</div>
            ) : inquilinosFiltrados.length === 0 ? (
              <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-xl">
                No se encontraron inquilinos activos.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inquilinosFiltrados.map((inq) => (
                  <div key={inq.id} className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                      <h2 className="text-lg font-bold text-gray-800">{inq.nombre} {inq.apellido}</h2>
                      <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full">Activo</span>
                    </div>
                    
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>🪪 C.I: <span className="font-medium text-black">{inq.cedula}</span></p>
                      <p>🏢 Ubicación: <span className="font-medium text-black">Piso {inq.piso}, Hab {inq.numero_habitacion} {inq.numero_cama ? `(Cama ${inq.numero_cama})` : ''}</span></p>
                      <p>💰 Alquiler: <span className="font-medium text-black">${inq.precio_alquiler}</span></p>
                      <p>📅 Vence: <span className="font-medium text-black">{inq.fecha_vencimiento ? new Date(inq.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-UY') : 'No definida'}</span></p>
                      <p className={`font-medium mt-2 ${inq.cuenta_pendiente > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {inq.cuenta_pendiente > 0 
                          ? `⚠️ Debe: $${inq.cuenta_pendiente}` 
                          : '✅ Al día'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
