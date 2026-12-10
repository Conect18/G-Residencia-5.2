'use client'

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [vencimientos, setVencimientos] = useState<any[]>([]); // Estado para las alertas
  const router = useRouter();

  useEffect(() => {
    const checkUserAndAlerts = async () => {
      // 1. Verificar sesión
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);

      // 2. Si hay sesión, buscar vencimientos cercanos
      if (session) {
        const hoy = new Date();
        const en5Dias = new Date();
        en5Dias.setDate(hoy.getDate() + 5);

        // Formatear fechas a YYYY-MM-DD para Supabase
        const fechaHoyStr = hoy.toISOString().split('T')[0];
        const fechaLimiteStr = en5Dias.toISOString().split('T')[0];

        const { data: alertas } = await supabase
          .from('inquilinos')
          .select('*')
          .eq('estado', 'activo')
          .gte('fecha_vencimiento', fechaHoyStr) // Vencen hoy o después
          .lte('fecha_vencimiento', fechaLimiteStr) // Hasta 5 días
          .order('fecha_vencimiento', { ascending: true });

        setVencimientos(alertas || []);
      }
      
      setLoading(false);
    };

    checkUserAndAlerts();

    // Escucha cambios en la sesión
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (!session) setVencimientos([]); // Limpiar alertas si cierra sesión
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100">Cargando...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-100 font-sans">
      
      {/* Cabecera Principal */}
      <header className="bg-purple-700 text-white p-6 shadow-md text-center relative">
        <h1 className="text-3xl font-bold">G-Residencia 5.2</h1>
        <p className="text-purple-200 mt-1">
          {user ? `Bienvenido, ${user.email}` : 'Panel de Administración'}
        </p>
        
        {user && (
          <button 
            onClick={handleLogout}
            className="mt-4 bg-red-600 hover:bg-red-700 text-white text-sm font-bold py-2 px-4 rounded-lg transition-colors"
          >
            Cerrar Sesión 🚪
          </button>
        )}
      </header>

      <main className="flex-grow flex flex-col items-center p-6 w-full max-w-4xl mx-auto">
        
        {/* 🔔 PANEL DE ALERTAS DE VENCIMIENTO 🔔 */}
        {user && vencimientos.length > 0 && (
          <div className="w-full max-w-2xl mb-8 bg-orange-100 border-l-4 border-orange-500 rounded-r-xl shadow-md p-4">
            <div className="flex items-center mb-2">
              <span className="text-2xl mr-2">⚠️</span>
              <h2 className="text-lg font-bold text-orange-800">Alquileres próximos a vencer</h2>
            </div>
            <p className="text-sm text-orange-700 mb-3">Los siguientes inquilinos vencen en los próximos 5 días:</p>
            
            <div className="space-y-2">
              {vencimientos.map(inq => {
                const fechaVence = new Date(inq.fecha_vencimiento + 'T00:00:00');
                const hoy = new Date();
                hoy.setHours(0,0,0,0);
                const diffTiempo = fechaVence.getTime() - hoy.getTime();
                const diasRestantes = Math.ceil(diffTiempo / (1000 * 3600 * 24));
                
                return (
                  <div key={inq.id} className="bg-white p-3 rounded-lg flex justify-between items-center shadow-sm">
                    <div>
                      <p className="font-bold text-gray-800">{inq.nombre} {inq.apellido}</p>
                      <p className="text-xs text-gray-500">Hab: {inq.numero_habitacion} | Debe: ${inq.cuenta_pendiente}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${diasRestantes === 0 ? 'bg-red-200 text-red-800' : 'bg-orange-200 text-orange-800'}`}>
                        {diasRestantes === 0 ? '¡Vence HOY!' : `En ${diasRestantes} días`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Grid de Botones Principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl mt-4">
          
          {/* Botón de Alta */}
          <Link href="/alta" className="block w-full">
            <button className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
              <span className="text-4xl mb-2">📝</span>
              <span className="text-2xl font-bold">Alta</span>
              <span className="text-sm text-purple-200 mt-1">Registrar Inquilino</span>
            </button>
          </Link>

          {/* Botón de Huéspedes */}
          <Link href="/huespedes" className="block w-full">
            <button className="w-full bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
              <span className="text-4xl mb-2">👥</span>
              <span className="text-2xl font-bold">Huéspedes</span>
              <span className="text-sm text-indigo-200 mt-1">Ver y buscar inquilinos</span>
            </button>
          </Link>

          {/* Botón de Pisos */}
          <Link href="/pisos" className="block w-full">
            <button className="w-full bg-gradient-to-r from-blue-600 to-blue-800 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
              <span className="text-4xl mb-2">🏢</span>
              <span className="text-2xl font-bold">Pisos</span>
              <span className="text-sm text-blue-200 mt-1">Gestión de Habitaciones</span>
            </button>
          </Link>

          {/* Botón de Salida */}
          <Link href="/salida" className="block w-full">
            <button className="w-full bg-gradient-to-r from-gray-700 to-gray-900 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
              <span className="text-4xl mb-2">🚪</span>
              <span className="text-2xl font-bold">Salida</span>
              <span className="text-sm text-gray-300 mt-1">Check-out de Inquilino</span>
            </button>
          </Link>

        </div>

        {/* Botón de Inicio de Sesión */}
        {!user && (
          <div className="mt-10 w-full max-w-2xl">
             <Link href="/login" className="block w-full">
               <button className="w-full bg-white border-2 border-purple-600 text-purple-700 font-bold py-4 rounded-xl shadow-sm hover:bg-purple-50 transition-colors">
                  Iniciar Sesión (Encargados / Funcionarios)
               </button>
             </Link>
          </div>
        )}

      </main>

      {/* Pie de Página */}
      <footer className="bg-gray-900 text-gray-300 p-8 text-center text-sm border-t-4 border-purple-600">
        <div className="mb-4">
          <h2 className="text-white font-bold text-lg">Ideasdelsur</h2>
          <p>Software de Gestión de Residencias</p>
        </div>
        
        <div className="flex flex-col md:flex-row justify-center items-center gap-4 mb-4">
          <span>📱 WhatsApp: <a href="https://wa.me/59896708797" className="text-purple-400 hover:underline">096 708 797</a></span>
          <span className="hidden md:inline">|</span>
          <span>✉️ Email: <a href="mailto:ideasdelsuruy@gmail.com" className="text-purple-400 hover:underline">ideasdelsuruy@gmail.com</a></span>
        </div>

        <div className="text-xs text-gray-500 mt-6 flex flex-col md:flex-row justify-center gap-2">
          <a href="#" className="hover:text-white hover:underline">Política de Privacidad</a>
          <span className="hidden md:inline">-</span>
          <a href="#" className="hover:text-white hover:underline">Ley de Protección de Datos</a>
          <span className="hidden md:inline">-</span>
          <span>© {new Date().getFullYear()} Ideasdelsur. Todos los derechos reservados.</span>
        </div>
      </footer>

    </div>
  );
}
