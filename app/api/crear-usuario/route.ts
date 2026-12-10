import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Usamos la llave secreta (solo en el servidor)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(req: Request) {
  try {
    const { email, password, nombre_completo, rol } = await req.json()

    // Validación básica
    if (!email || !password || !nombre_completo || !rol) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 })
    }

    // 1. Crear el usuario en Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true // Lo confirmamos automáticamente para que pueda entrar sin verificar correo
    })

    if (authError) throw authError

    // 2. Crear su perfil con el rol asignado
    if (authData.user) {
      const { error: profileError } = await supabaseAdmin.from('profiles').insert({
        id: authData.user.id,
        rol: rol, // 'encargado' o 'funcionario'
        nombre_completo: nombre_completo,
        email: email
      })

      if (profileError) throw profileError
    }

    return NextResponse.json({ message: 'Usuario creado exitosamente' }, { status: 200 })
  } catch (error: any) {
    console.error('Error al crear usuario:', error)
    return NextResponse.json({ error: error.message || 'Error interno del servidor' }, { status: 400 })
  }
}