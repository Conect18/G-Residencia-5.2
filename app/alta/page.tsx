'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import AuthGuard from '@/components/AuthGuard'

// --- COMPONENTE DE FIRMA TÁCTIL ---
function SignaturePad({ label, onSave, onClear }: { label: string, onSave: (dataUrl: string) => void, onClear: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#000000'
  }, [])

  const getCoordinates = (e: any) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return { x: clientX - rect.left, y: clientY - rect.top }
  }

  const startDrawing = (e: any) => {
    e.preventDefault()
    const { x, y } = getCoordinates(e)
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) { ctx.beginPath(); ctx.moveTo(x, y); setIsDrawing(true) }
  }

  const draw = (e: any) => {
    e.preventDefault()
    if (!isDrawing) return
    const { x, y } = getCoordinates(e)
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) { ctx.lineTo(x, y); ctx.stroke() }
  }

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false)
      onSave(canvasRef.current?.toDataURL('image/png') || '')
    }
  }

  const clear = () => {
    canvasRef.current?.getContext('2d')?.clearRect(0,0,300,150)
    onSave('')
    onClear()
  }

  return (
    <div className="flex flex-col w-full">
      <label className="text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="border-2 border-dashed border-gray-400 rounded-lg bg-gray-50 overflow-hidden">
        <canvas
          ref={canvasRef} width={300} height={150}
          className="w-full h-[150px] touch-none cursor-crosshair"
          onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
          onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}
        />
      </div>
      <button type="button" onClick={clear} className="text-xs text-red-500 mt-1 self-end hover:underline">
        Borrar firma
      </button>
    </div>
  )
}
// ------------------------------------------------

export default function AltaPage() {
  const formRef = useRef<HTMLFormElement>(null)
  const [loading, setLoading] = useState(false)
  const [mensaje, setMensaje] = useState<{tipo: 'error' | 'exito', texto: string} | null>(null)
  
  const [habitaciones, setHabitaciones] = useState<any[]>([])
  const [habSeleccionada, setHabSeleccionada] = useState('')

  const [firmaInquilino, setFirmaInquilino] = useState('')
  const [firmaFuncionario, setFirmaFuncionario] = useState('')
  const [firmaKey, setFirmaKey] = useState(0)

  useEffect(() => {
    const fetchHabitaciones = async () => {
      const { data } = await supabase.from('habitaciones').select('*').order('piso')
      setHabitaciones(data || [])
    }
    fetchHabitaciones()
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!habSeleccionada) {
      setMensaje({ tipo: 'error', texto: 'Debes seleccionar una habitación.' })
      return
    }

    setLoading(true)
    setMensaje(null)

    const formData = new FormData(e.currentTarget)
    const habObj = habitaciones.find(h => h.id === habSeleccionada)

    const nuevoInquilino = {
      nombre: formData.get('nombre'),
      apellido: formData.get('apellido'),
      cedula: formData.get('cedula'),
      nacionalidad: formData.get('nacionalidad'),
      fecha_nacimiento: formData.get('fecha_nacimiento') || null,
      piso: habObj ? habObj.piso : null,
      numero_habitacion: habObj ? habObj.numero_habitacion : null,
      numero_cama: formData.get('numero_cama'),
      contacto_emergencia_nombre: formData.get('emergencia_nombre'),
      contacto_emergencia_telefono: formData.get('emergencia_telefono'),
      contacto_emergencia_parentesco: formData.get('emergencia_parentesco'),
      precio_alquiler: Number(formData.get('precio_alquiler')),
      fecha_vencimiento: formData.get('fecha_vencimiento') || null,
      monto_entregado: Number(formData.get('monto_entregado')),
      firma_inquilino_alta: firmaInquilino || null,
      firma_funcionario_alta: firmaFuncionario || null,
    }

    const { error } = await supabase.from('inquilinos').insert([nuevoInquilino])

    if (error) {
      console.error(error)
      if (error.code === '23505') {
        setMensaje({ tipo: 'error', texto: 'Error: Esta cédula ya está registrada.' })
      } else {
        setMensaje({ tipo: 'error', texto: `Error al guardar: ${error.message}` })
      }
      setLoading(false)
    } else {
      // --- REGISTRO DE AUDITORÍA ---
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('auditoria').insert([{
          usuario_id: user.id,
          accion: 'Alta de Inquilino',
          detalles: { 
            inquilino: `${nuevoInquilino.nombre} ${nuevoInquilino.apellido}`, 
            cedula: nuevoInquilino.cedula, 
            habitacion: nuevoInquilino.numero_habitacion 
          }
        }])
      }
      // -----------------------------

      setMensaje({ tipo: 'exito', texto: '¡Inquilino registrado con éxito! Listo para el siguiente.' })
      
      if (formRef.current) formRef.current.reset()
      setHabSeleccionada('')
      setFirmaInquilino('')
      setFirmaFuncionario('')
      setFirmaKey(prev => prev + 1)
      
      setLoading(false)
      setTimeout(() => setMensaje(null), 4000)
    }
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-100 p-4 md:p-6 font-sans">
        <div className="max-w-2xl mx-auto">
          
          <Link href="/" className="text-purple-600 font-bold mb-4 inline-block hover:underline">
            ← Volver al Panel
          </Link>

          <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border-t-4 border-purple-600">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Registrar Nuevo Inquilino</h1>

            {mensaje && (
              <div className={`p-4 rounded-lg mb-6 text-center text-sm font-bold ${mensaje.tipo === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {mensaje.texto}
              </div>
            )}

            <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                  <input required type="text" name="nombre" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Apellido *</label>
                  <input required type="text" name="apellido" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cédula de Identidad *</label>
                  <input required type="text" name="cedula" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nacionalidad</label>
                  <input type="text" name="nacionalidad" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de Nacimiento</label>
                  <input type="date" name="fecha_nacimiento" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Habitación Asignada *</label>
                  <select 
                    required 
                    value={habSeleccionada} 
                    onChange={(e) => setHabSeleccionada(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black bg-white"
                  >
                    <option value="">-- Seleccionar Habitación --</option>
                    {habitaciones.map(hab => (
                      <option key={hab.id} value={hab.id}>
                        Piso {hab.piso} - Hab. {hab.numero_habitacion} ({hab.capacidad_camas} camas)
                      </option>
                    ))}
                  </select>
                  {habitaciones.length === 0 && (
                    <p className="text-xs text-red-500 mt-1">No hay habitaciones creadas. Ve al módulo "Pisos" primero.</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cama (si aplica)</label>
                  <input type="text" name="numero_cama" placeholder="Ej: A" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                <div className="md:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Contacto</label>
                  <input type="text" name="emergencia_nombre" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                  <input type="tel" name="emergencia_telefono" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Parentesco</label>
                  <input type="text" name="emergencia_parentesco" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4 bg-gray-50 p-4 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Precio Alquiler *</label>
                  <input required type="number" step="0.01" name="precio_alquiler" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Monto Entregado</label>
                  <input type="number" step="0.01" name="monto_entregado" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Vencimiento</label>
                  <input type="date" name="fecha_vencimiento" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
                </div>
              </div>

              <div className="border-t pt-6">
                <h2 className="text-lg font-bold text-gray-700 mb-4">Firmas de Conformidad</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6" key={firmaKey}>
                  <SignaturePad label="Firma del Inquilino" onSave={setFirmaInquilino} onClear={() => setFirmaInquilino('')} />
                  <SignaturePad label="Firma de quien da el Alta" onSave={setFirmaFuncionario} onClear={() => setFirmaFuncionario('')} />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || habitaciones.length === 0}
                className="w-full bg-purple-700 text-white font-bold py-4 rounded-xl hover:bg-purple-800 transition-colors disabled:bg-purple-400 mt-4"
              >
                {loading ? 'Guardando...' : 'Guardar Inquilino'}
              </button>
            </form>

          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
