'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

// --- COMPONENTE DE FIRMA TÁCTIL (CANVAS) ---
function SignaturePad({ label, onSave }: { label: string, onSave: (dataUrl: string) => void }) {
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
    if (ctx) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      setIsDrawing(true)
    }
  }

  const draw = (e: any) => {
    e.preventDefault()
    if (!isDrawing) return
    const { x, y } = getCoordinates(e)
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) {
      ctx.lineTo(x, y)
      ctx.stroke()
    }
  }

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false)
      const canvas = canvasRef.current
      if (canvas) {
        // Guardamos la firma como una imagen en texto (Base64)
        onSave(canvas.toDataURL('image/png'))
      }
    }
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      onSave('')
    }
  }

  return (
    <div className="flex flex-col w-full">
      <label className="text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="border-2 border-dashed border-gray-400 rounded-lg bg-gray-50 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={300}
          height={150}
          className="w-full h-[150px] touch-none cursor-crosshair"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>
      <button type="button" onClick={clear} className="text-xs text-red-500 mt-1 self-end hover:underline">
        Borrar firma
      </button>
    </div>
  )
}
// -------------------------------------------

export default function AltaPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [mensaje, setMensaje] = useState<{tipo: 'error' | 'exito', texto: string} | null>(null)
  
  // Estados para guardar las firmas
  const [firmaInquilino, setFirmaInquilino] = useState('')
  const [firmaFuncionario, setFirmaFuncionario] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setMensaje(null)

    const formData = new FormData(e.currentTarget)
    
    const nuevoInquilino = {
      nombre: formData.get('nombre'),
      apellido: formData.get('apellido'),
      cedula: formData.get('cedula'),
      nacionalidad: formData.get('nacionalidad'),
      fecha_nacimiento: formData.get('fecha_nacimiento') || null,
      piso: Number(formData.get('piso')),
      numero_habitacion: formData.get('numero_habitacion'),
      numero_cama: formData.get('numero_cama'),
      contacto_emergencia_nombre: formData.get('emergencia_nombre'),
      contacto_emergencia_telefono: formData.get('emergencia_telefono'),
      contacto_emergencia_parentesco: formData.get('emergencia_parentesco'),
      precio_alquiler: Number(formData.get('precio_alquiler')),
      fecha_vencimiento: formData.get('fecha_vencimiento') || null,
      monto_entregado: Number(formData.get('monto_entregado')),
      // Agregamos las firmas (si están vacías, enviamos null)
      firma_inquilino_alta: firmaInquilino || null,
      firma_funcionario_alta: firmaFuncionario || null,
    }

    const { error } = await supabase.from('inquilinos').insert([nuevoInquilino])

    if (error) {
      console.error(error)
      // Mejoramos el manejo de errores para que muestre el error real
      if (error.code === '23505') {
        setMensaje({ tipo: 'error', texto: 'Error: Esta cédula ya está registrada en el sistema.' })
      } else {
        setMensaje({ tipo: 'error', texto: `Error al guardar: ${error.message}` })
      }
    } else {
      setMensaje({ tipo: 'exito', texto: '¡Inquilino registrado con éxito!' })
      e.currentTarget.reset()
      setFirmaInquilino('')
      setFirmaFuncionario('')
      setTimeout(() => router.push('/'), 2000)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6 font-sans">
      <div className="max-w-2xl mx-auto">
        
        <Link href="/" className="text-purple-600 font-bold mb-4 inline-block hover:underline">
          ← Volver al Panel
        </Link>

        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border-t-4 border-purple-600">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">Registrar Nuevo Inquilino</h1>

          {mensaje && (
            <div className={`p-4 rounded-lg mb-6 text-center text-sm ${mensaje.tipo === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {mensaje.texto}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Datos Personales */}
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

            {/* Ubicación */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Piso *</label>
                <input required type="number" name="piso" placeholder="Ej: 1" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Habitación *</label>
                <input required type="text" name="numero_habitacion" placeholder="Ej: 101" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cama (si aplica)</label>
                <input type="text" name="numero_cama" placeholder="Ej: A" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
              </div>
            </div>

            {/* Contacto de Emergencia */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Contacto Emergencia</label>
                <input type="text" name="emergencia_nombre" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono Emergencia</label>
                <input type="tel" name="emergencia_telefono" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Parentesco</label>
                <input type="text" name="emergencia_parentesco" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-black" />
              </div>
            </div>

            {/* Datos Financieros */}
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

            {/* Sección de Firmas */}
            <div className="border-t pt-6">
              <h2 className="text-lg font-bold text-gray-700 mb-4">Firmas de Conformidad</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SignaturePad label="Firma del Inquilino" onSave={setFirmaInquilino} />
                <SignaturePad label="Firma de quien da el Alta (Funcionario)" onSave={setFirmaFuncionario} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-purple-700 text-white font-bold py-4 rounded-xl hover:bg-purple-800 transition-colors disabled:bg-purple-400 mt-4"
            >
              {loading ? 'Guardando...' : 'Guardar Inquilino'}
            </button>
          </form>

        </div>
      </div>
    </div>
  )
}
