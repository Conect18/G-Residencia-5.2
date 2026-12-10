import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Cliente de administrador (tiene poder para borrar usuarios de Auth)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(req: Request) {
  try {
    const { userId } = await req.json()

    if (!userId) throw new Error("Falta el ID del usuario")

    // Borrar de Auth (esto borra también su perfil por la relación en cascada)
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (error) throw error

    return NextResponse.json({ message: 'Usuario eliminado definitivamente' }, { status: 200 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}ss