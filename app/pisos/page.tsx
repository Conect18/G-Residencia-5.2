'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import AuthGuard from '@/components/AuthGuard'

export default function PisosPage() {
  const [habitaciones, setHabitaciones] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [mensaje, setMensaje] = useState<{tipo: 'error' | 'exito', texto: string} | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const [creando, setCreando] = useState(false)

  const fetchHabitaciones = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('habitaciones')
      .select('*')
      .order('piso', { ascending: true })
      .order('numero_habitacion', { ascending: true })

    if (error) {
      console.error('Error cargando habitaciones:', error)
    } else {
      setHabitaciones(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchHabitaciones()
  }, [])

  const handleCrear = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setCreando(true)
    setMensaje(null)

    const formData = new FormData(e.currentTarget)
    const nuevaHab = {
      piso: Number(formData.get('piso')),
      numero_habitacion: formData.get('numero_habitacion'),
      capacidad_camas: Number(formData.get('capacidad_camas')),
    }

    const { error } = await supabase.from('habitaciones').insert([nuevaHab])

    if (error) {
      setMensaje({ tipo: 'error', texto: `Error: ${error.message}` })
    } else {
      // --- REGISTRO DE AUDITORÍA ---
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('auditoria').insert([{
          usuario_id: user.id,
          accion: 'Creación de Habitación',
          detalles: { piso: nuevaHab.piso, habitacion: nuevaHab.numero_habitacion }
        }])
      }
      // -----------------------------

      setMensaje({ tipo: 'exito', texto: '¡Habitación agregada con éxito!' })
      if (formRef.current) formRef.current.reset()
      fetchHabitaciones()
      setTimeout(() => setMensaje(null), 3000)
    }
    setCreando(false)
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-100 p-4 md:p-6 font-sans">
        <div className="max-w-4xl mx-auto">
          
          <Link href="/" className="text-purple-600 font-bold mb-4 inline-block hover:underline">
            ← Volver al Panel
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="md:col-span-1">
              <div className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-blue-600 sticky top-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Agregar Habitación</h2>
                
                {mensaje && (
                  <div className={`p-3 rounded-lg mb-4 text-xs font-bold ${mensaje.tipo === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {mensaje.texto}
                  </div>
                )}

                <form ref={formRef} onSubmit={handleCrear} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Piso *</label>
                    <input required type="number" name="piso" placeholder="Ej: 1" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-black" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nro. Habitación *</label>
                    <input required type="text" name="numero_habitacion" placeholder="Ej: 101" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-black" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cant. Camas *</label>
                    <input required type="number" name="capacidad_camas" defaultValue={1} min={1} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-black" />
                  </div>
                  <button type="submit" disabled={creando} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:bg-blue-400">
                    {creando ? 'Guardando...' : 'Guardar Habitación'}
                  </button>
                </form>
              </div>
            </div>

            <div className="md:col-span-2">
              <div className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-indigo-600">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">Gestión de Habitaciones</h1>
                
                {loading ? (
                  <p className="text-center text-gray-500 py-10">Cargando habitaciones...</p>
                ) : habitaciones.length === 0 ? (
                  <div className="text-center py-10 bg-gray-50 rounded-xl">
                    <p className="text-gray-500">No hay habitaciones registradas.</p>
                    <p className="text-sm text-gray-400 mt-1">Usa el formulario de la izquierda para crear la primera.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {habitaciones.map((hab) => (
                      <div key={hab.id} className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded-full">Piso {hab.piso}</span>
                            <span className="text-xl">🏢</span>
                          </div>
                          <h3 className="text-lg font-bold text-gray-800">Habitación {hab.numero_habitacion}</h3>
                          <p className="text-sm text-gray-600 mt-1">🛏️ Capacidad: {hab.capacidad_camas} cama(s)</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
