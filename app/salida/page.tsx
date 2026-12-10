'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AuthGuard from '@/components/AuthGuard'

// --- COMPONENTE DE FIRMA TÁCTIL ---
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
      <button type="button" onClick={() => { canvasRef.current?.getContext('2d')?.clearRect(0,0,300,150); onSave('') }} className="text-xs text-red-500 mt-1 self-end hover:underline">
        Borrar firma
      </button>
    </div>
  )
}
// ------------------------------------------------

export default function SalidaPage() {
  const router = useRouter()
  const [inquilinos, setInquilinos] = useState<any[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [seleccionado, setSeleccionado] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [mensaje, setMensaje] = useState<{tipo: 'error' | 'exito', texto: string} | null>(null)
  
  const [firmaInquilino, setFirmaInquilino] = useState('')
  const [firmaFuncionario, setFirmaFuncionario] = useState('')
  const [mostrarPDF, setMostrarPDF] = useState(false)
  const [generandoPDF, setGenerandoPDF] = useState(false)
  
  const [pagoCaja, setPagoCaja] = useState<number | string>('')

  useEffect(() => {
    const fetchActivos = async () => {
      const { data } = await supabase.from('inquilinos').select('*').eq('estado', 'activo')
      setInquilinos(data || [])
    }
    fetchActivos()
  }, [])

  const filtrados = inquilinos.filter(i => 
    i.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    i.apellido.toLowerCase().includes(busqueda.toLowerCase()) ||
    i.cedula.includes(busqueda)
  )

  const handleSalida = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!seleccionado) return
    setLoading(true)
    setMensaje(null)

    const montoPagado = Number(pagoCaja) || 0
    const nuevaDeuda = seleccionado.cuenta_pendiente - montoPagado
    const nuevoMontoEntregado = (seleccionado.monto_entregado || 0) + montoPagado

    const { error } = await supabase
      .from('inquilinos')
      .update({
        estado: 'inactivo',
        fecha_salida: new Date().toISOString(),
        monto_entregado: nuevoMontoEntregado,
        firma_inquilino_salida: firmaInquilino || null,
        firma_funcionario_salida: firmaFuncionario || null,
      })
      .eq('id', seleccionado.id)

    if (error) {
      setMensaje({ tipo: 'error', texto: 'Error al registrar la salida.' })
      setLoading(false)
    } else {
      // --- REGISTRO DE AUDITORÍA ---
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('auditoria').insert([{
          usuario_id: user.id,
          accion: 'Salida de Inquilino',
          detalles: { 
            inquilino: `${seleccionado.nombre} ${seleccionado.apellido}`, 
            cedula: seleccionado.cedula,
            pago_en_caja: montoPagado,
            deuda_restante: nuevaDeuda > 0 ? nuevaDeuda : 0
          }
        }])
      }
      // -----------------------------

      setSeleccionado({
        ...seleccionado,
        monto_entregado: nuevoMontoEntregado,
        cuenta_pendiente: nuevaDeuda > 0 ? nuevaDeuda : 0
      })
      
      setMensaje({ tipo: 'exito', texto: '¡Salida registrada con éxito! Ya puedes generar el comprobante.' })
      setMostrarPDF(true)
      setLoading(false)
    }
  }

  const generarPDF = async () => {
    const elemento = document.getElementById('documento-pdf')
    if (!elemento) return
    
    setGenerandoPDF(true)

    try {
      const html2pdf = (await import('html2pdf.js')).default

      const opciones = {
        margin: 10,
        filename: `Comprobante_Salida_${seleccionado.nombre}_${seleccionado.apellido}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      }

      html2pdf().set(opciones).from(elemento).toPdf().get('pdf').then((pdf: any) => {
        const blobUrl = pdf.output('bloburl');
        const win = window.open(blobUrl, '_blank');
        if (!win) {
            pdf.save(`Comprobante_${seleccionado.nombre}.pdf`);
        }
        setGenerandoPDF(false)
      });

    } catch (error) {
      console.error("Error generando PDF:", error)
      alert("Hubo un error al generar el PDF.")
      setGenerandoPDF(false)
    }
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-100 p-4 md:p-6 font-sans">
        <div className="max-w-2xl mx-auto">
          <Link href="/" className="text-purple-600 font-bold mb-4 inline-block hover:underline">
            ← Volver al Panel
          </Link>

          <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border-t-4 border-gray-700">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Check-out de Inquilino</h1>

            {mensaje && (
              <div className={`p-4 rounded-lg mb-6 text-center text-sm font-bold ${mensaje.tipo === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {mensaje.texto}
              </div>
            )}

            {mostrarPDF ? (
              <div className="text-center space-y-4 py-8">
                <p className="text-gray-700 font-medium">El comprobante está listo. Toca el botón para visualizarlo y descargarlo.</p>
                <button 
                  onClick={generarPDF}
                  disabled={generandoPDF}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-8 rounded-xl shadow-lg transition-colors flex items-center justify-center mx-auto gap-2 disabled:bg-green-400"
                >
                  {generandoPDF ? 'Generando documento...' : '📄 Ver / Descargar PDF'}
                </button>
                
                <button 
                  onClick={() => router.push('/')}
                  className="block w-full mt-4 bg-purple-100 text-purple-700 font-bold py-3 rounded-xl hover:bg-purple-200 transition-colors"
                >
                  Volver al Panel Principal
                </button>
              </div>
            ) : !seleccionado ? (
              
              <div>
                <div className="relative mb-4">
                  <input 
                    type="text" placeholder="Buscar inquilino para dar salida..." 
                    value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
                    className="w-full p-4 pl-12 rounded-xl border border-gray-300 text-black focus:ring-2 focus:ring-gray-500"
                  />
                  <span className="absolute left-4 top-4 text-xl text-gray-400">🔍</span>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {filtrados.map(inq => (
                    <button key={inq.id} onClick={() => { setSeleccionado(inq); setPagoCaja(''); }} className="w-full text-left p-4 bg-gray-50 hover:bg-gray-200 rounded-lg border transition-colors">
                      <p className="font-bold text-gray-800">{inq.nombre} {inq.apellido}</p>
                      <p className="text-sm text-gray-600">CI: {inq.cedula} | Hab: {inq.numero_habitacion}</p>
                    </button>
                  ))}
                  {filtrados.length === 0 && <p className="text-center text-gray-500 py-4">No se encontraron inquilinos activos.</p>}
                </div>
              </div>
            ) : (
              
              <form onSubmit={handleSalida} className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6">
                  <p className="text-sm text-gray-500">Dando salida a:</p>
                  <p className="text-xl font-bold text-gray-800">{seleccionado.nombre} {seleccionado.apellido}</p>
                  <p className="text-gray-600">CI: {seleccionado.cedula}</p>
                  <button type="button" onClick={() => setSeleccionado(null)} className="text-sm text-purple-600 hover:underline mt-2">
                    Cambiar inquilino
                  </button>
                </div>

                <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg">
                  <p className="font-bold text-orange-800 mb-2">Estado Financiero</p>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Alquiler pactado:</span>
                    <span className="font-bold">${seleccionado.precio_alquiler}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Total entregado a la fecha:</span>
                    <span className="font-bold">${seleccionado.monto_entregado || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-4 text-red-600 font-bold border-t border-orange-200 pt-2">
                    <span>Deuda Pendiente:</span>
                    <span>${seleccionado.cuenta_pendiente || 0}</span>
                  </div>
                  
                  {seleccionado.cuenta_pendiente > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-orange-800 mb-1">¿El inquilino abona algo antes de irse?</label>
                      <input 
                        type="number" step="0.01" 
                        value={pagoCaja} onChange={(e) => setPagoCaja(e.target.value)}
                        placeholder="Monto a pagar ahora" 
                        className="w-full px-4 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-black" 
                      />
                    </div>
                  )}
                </div>

                <div className="border-t pt-4">
                  <h2 className="text-lg font-bold text-gray-700 mb-4">Firmas de Salida</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <SignaturePad label="Firma del Inquilino" onSave={setFirmaInquilino} />
                    <SignaturePad label="Firma del Funcionario" onSave={setFirmaFuncionario} />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="w-full bg-gray-800 text-white font-bold py-4 rounded-xl hover:bg-gray-900 transition-colors disabled:bg-gray-400">
                  {loading ? 'Procesando...' : 'Confirmar Salida (Check-out)'}
                </button>
              </form>
            )}

            {/* --- PLANTILLA OCULTA PARA EL PDF --- */}
            {mostrarPDF && (
              <div style={{ position: 'absolute', top: 0, left: '-9999px', zIndex: -100 }}>
                <div id="documento-pdf" style={{ padding: '40px', backgroundColor: '#ffffff', color: '#000000', width: '210mm', minHeight: '297mm', fontFamily: 'Arial, sans-serif' }}>
                  
                  <div style={{ textAlign: 'center', borderBottom: '2px solid #333', paddingBottom: '15px', marginBottom: '20px' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 'bold', textTransform: 'uppercase', margin: 0 }}>Comprobante de Salida de Residencia</h1>
                    <p style={{ fontSize: '14px', marginTop: '5px' }}>G-Residencia 5.2 - Ideasdelsur</p>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>1. Datos del Inquilino</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '14px' }}>
                      <p><strong>Nombre completo:</strong> {seleccionado.nombre} {seleccionado.apellido}</p>
                      <p><strong>Cédula:</strong> {seleccionado.cedula}</p>
                      <p><strong>Nacionalidad:</strong> {seleccionado.nacionalidad || 'No especificada'}</p>
                      <p><strong>Fecha de Nacimiento:</strong> {seleccionado.fecha_nacimiento || 'No especificada'}</p>
                    </div>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>2. Datos de la Estadía</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '14px' }}>
                      <p><strong>Ubicación:</strong> Piso {seleccionado.piso}, Habitación {seleccionado.numero_habitacion} {seleccionado.numero_cama ? `(Cama ${seleccionado.numero_cama})` : ''}</p>
                      <p><strong>Fecha de Ingreso:</strong> {new Date(seleccionado.fecha_ingreso).toLocaleDateString('es-UY')}</p>
                      <p><strong>Fecha de Salida:</strong> {new Date().toLocaleDateString('es-UY')}</p>
                    </div>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>3. Estado Financiero</h2>
                    <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
                      <p><strong>Precio Alquiler Pactado:</strong> ${seleccionado.precio_alquiler}</p>
                      <p><strong>Total Abonado (incluyendo salida):</strong> ${seleccionado.monto_entregado || 0}</p>
                      <p style={{ fontWeight: 'bold', color: seleccionado.cuenta_pendiente > 0 ? '#cc0000' : '#006600' }}>
                        <strong>Saldo Final:</strong> {seleccionado.cuenta_pendiente > 0 ? `Deuda de $${seleccionado.cuenta_pendiente}` : 'Sin deudas (Al día)'}
                      </p>
                    </div>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>4. Firmas de Ingreso</h2>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '40px', marginTop: '15px' }}>
                      <div style={{ textAlign: 'center', width: '50%' }}>
                        {seleccionado.firma_inquilino_alta && <img src={seleccionado.firma_inquilino_alta} alt="Firma" style={{ height: '80px', margin: '0 auto 10px auto', objectFit: 'contain' }} />}
                        <div style={{ borderTop: '1px solid #000', width: '100%' }}></div>
                        <p style={{ fontSize: '12px', marginTop: '5px' }}>Firma del Inquilino</p>
                      </div>
                      <div style={{ textAlign: 'center', width: '50%' }}>
                        {seleccionado.firma_funcionario_alta && <img src={seleccionado.firma_funcionario_alta} alt="Firma" style={{ height: '80px', margin: '0 auto 10px auto', objectFit: 'contain' }} />}
                        <div style={{ borderTop: '1px solid #000', width: '100%' }}></div>
                        <p style={{ fontSize: '12px', marginTop: '5px' }}>Firma del Funcionario</p>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '30px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>5. Firmas de Egreso</h2>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '40px', marginTop: '15px' }}>
                      <div style={{ textAlign: 'center', width: '50%' }}>
                        {firmaInquilino && <img src={firmaInquilino} alt="Firma" style={{ height: '80px', margin: '0 auto 10px auto', objectFit: 'contain' }} />}
                        <div style={{ borderTop: '1px solid #000', width: '100%' }}></div>
                        <p style={{ fontSize: '12px', marginTop: '5px' }}>Firma del Inquilino</p>
                      </div>
                      <div style={{ textAlign: 'center', width: '50%' }}>
                        {firmaFuncionario && <img src={firmaFuncionario} alt="Firma" style={{ height: '80px', margin: '0 auto 10px auto', objectFit: 'contain' }} />}
                        <div style={{ borderTop: '1px solid #000', width: '100%' }}></div>
                        <p style={{ fontSize: '12px', marginTop: '5px' }}>Firma del Funcionario</p>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '2px solid #ccc', textAlign: 'center', fontSize: '12px', color: '#555' }}>
                    <p style={{ fontWeight: 'bold' }}>Ideasdelsur - Software de Gestión de Residencias</p>
                    <p>WhatsApp: 096 708 797 | Email: ideasdelsuruy@gmail.com</p>
                    <p style={{ marginTop: '5px' }}>Documento generado automáticamente por G-Residencia 5.2</p>
                  </div>

                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
