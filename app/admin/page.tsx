'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import AuthGuard from '@/components/AuthGuard'

export default function AdminPage() {
  const [loading, setLoading] = useState(false)
  const [mensaje, setMensaje] = useState<{tipo: 'error' | 'exito', texto: string} | null>(null)
  const [equipo, setEquipo] = useState<any[]>([])

  const fetchEquipo = async () => {
    const { data } = await supabase.from('profiles').select('*').neq('rol', 'dueño')
    setEquipo(data || [])
  }

  useEffect(() => {
    fetchEquipo()
  }, [])

  const handleCrearUsuario = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setMensaje(null)

    const formData = new FormData(e.currentTarget)
    const datos = {
      email: formData.get('email'),
      password: formData.get('password'),
      nombre_completo: formData.get('nombre_completo'),
      rol: formData.get('rol')
    }

    const res = await fetch('/api/crear-usuario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    })

    const result = await res.json()
    if (!res.ok) {
      setMensaje({ tipo: 'error', texto: result.error || 'Error al crear usuario' })
    } else {
      setMensaje({ tipo: 'exito', texto: '¡Usuario creado con éxito!' })
      e.currentTarget.reset()
      fetchEquipo()
      setTimeout(() => setMensaje(null), 4000)
    }
    setLoading(false)
  }

  const handleEliminar = async (userId: string, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar definitivamente a ${nombre}? Perderá todo acceso.`)) return;
    
    const res = await fetch('/api/eliminar-usuario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    })

    if (res.ok) {
      setMensaje({ tipo: 'exito', texto: 'Usuario eliminado del sistema.' })
      fetchEquipo() // Actualizamos la lista
    } else {
      setMensaje({ tipo: 'error', texto: 'No se pudo eliminar al usuario.' })
    }
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-100 p-4 md:p-6 font-sans">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="text-purple-600 font-bold mb-4 inline-block hover:underline">
            ← Volver al Panel
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Formulario de Creación */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-purple-600">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Registrar Nuevo Empleado</h2>
              {mensaje && (
                <div className={`p-3 rounded-lg mb-4 text-sm font-bold ${mensaje.tipo === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                  {mensaje.texto}
                </div>
              )}
              <form onSubmit={handleCrearUsuario} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo *</label>
                  <input required type="text" name="nombre_completo" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico *</label>
                  <input required type="email" name="email" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña Temporal *</label>
                  <input required type="text" name="password" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rol *</label>
                  <select required name="rol" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black bg-white">
                    <option value="funcionario">Funcionario</option>
                    <option value="encargado">Encargado</option>
                  </select>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-purple-600 text-white font-bold py-3 rounded-xl hover:bg-purple-700 transition-colors disabled:bg-purple-400">
                  {loading ? 'Creando...' : 'Crear Usuario'}
                </button>
              </form>
            </div>

            {/* Lista del Equipo */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-indigo-600">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Mi Equipo</h2>
              {equipo.length === 0 ? (
                <p className="text-gray-500 text-center py-6">No hay empleados registrados.</p>
              ) : (
                <div className="space-y-3">
                  {equipo.map(emp => (
                    <div key={emp.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-gray-800">{emp.nombre_completo}</p>
                        <p className="text-sm text-gray-600">{emp.email}</p>
                        <span className="inline-block mt-1 text-xs font-bold px-2 py-1 bg-purple-100 text-purple-700 rounded-full uppercase">
                          {emp.rol}
                        </span>
                      </div>
                      <button 
                        onClick={() => handleEliminar(emp.id, emp.nombre_completo)}
                        className="text-red-500 hover:bg-red-100 p-2 rounded-lg transition-colors"
                        title="Eliminar usuario"
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </AuthGuard>
  )
}