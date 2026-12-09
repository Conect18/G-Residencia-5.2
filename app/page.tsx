'use client' // <-- Muy importante para que la página sea dinámica

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Esta función revisa si hay un usuario logueado al cargar la página
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
      setLoading(false);
    };

    checkUser();

    // Escucha cambios en la sesión (ej. cuando el usuario hace clic en "Cerrar Sesión")
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Función para cerrar sesión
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
        
        {/* Botón de Cerrar Sesión (solo aparece si estás logueado) */}
        {user && (
          <button 
            onClick={handleLogout}
            className="mt-4 bg-red-600 hover:bg-red-700 text-white text-sm font-bold py-2 px-4 rounded-lg transition-colors"
          >
            Cerrar Sesión 🚪
          </button>
        )}
      </header>

      {/* Contenido Principal (Panel Frontal) */}
      <main className="flex-grow flex flex-col items-center justify-center p-6 w-full max-w-4xl mx-auto">
        
        {/* Grid de Botones Principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
          
          {/* Botón de Alta */}
          <Link href="/alta" className="block w-full">
            <button className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
              <span className="text-4xl mb-2">📝</span>
              <span className="text-2xl font-bold">Alta</span>
              <span className="text-sm text-purple-200 mt-1">Registrar Inquilino</span>
            </button>
           </Link>

          {/* Botón de Huéspedes con Búsqueda */}
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 p-6 rounded-2xl shadow-lg flex flex-col">
            <div className="flex items-center justify-center mb-4">
              <span className="text-3xl mr-2">👥</span>
              <span className="text-2xl font-bold text-white">Huéspedes</span>
            </div>
            <div className="relative w-full">
              <input 
                type="text" 
                placeholder="Buscar inquilino..." 
                className="w-full p-3 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
              <span className="absolute right-3 top-3 text-gray-400">🔍</span>
            </div>
          </div>

          {/* Botón de Pisos */}
          <button className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
            <span className="text-4xl mb-2">🏢</span>
            <span className="text-2xl font-bold">Pisos</span>
            <span className="text-sm text-blue-200 mt-1">Gestión de Habitaciones</span>
          </button>

          {/* Botón de Salida */}
          <button className="bg-gradient-to-r from-gray-700 to-gray-900 text-white p-8 rounded-2xl shadow-lg hover:scale-105 transition-transform flex flex-col items-center justify-center">
            <span className="text-4xl mb-2">🚪</span>
            <span className="text-2xl font-bold">Salida</span>
            <span className="text-sm text-gray-300 mt-1">Check-out de Inquilino</span>
          </button>

        </div>

        {/* Botón de Inicio de Sesión (SOLO aparece si NO estás logueado) */}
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

      {/* Pie de Página (Footer Legal) */}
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
