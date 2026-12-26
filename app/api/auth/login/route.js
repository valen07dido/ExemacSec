import { NextResponse } from 'next/server';
import { createAdminToken, getAdminCookie, isAdminRole } from '@/lib/admin-session';
import { getDbConnection, sql } from '@/lib/db';

export async function POST(request) {
  try {
    const { username, password } = (await request.json().catch(() => null)) || {};

    if (typeof username !== 'string' || !username || typeof password !== 'string' || !password) {
      return NextResponse.json({ error: 'Faltan credenciales' }, { status: 400 });
    }

    const pool = await getDbConnection();
    const result = await pool.request()
      .input('username', sql.VarChar, username)
      .input('password', sql.VarChar, password)
      .query('SELECT Id, Nombre, Calificacion FROM Usuarios WHERE Nombre = @username AND Clave = @password');

    const user = result.recordset[0];
    if (!user) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    if (!isAdminRole(user.Calificacion)) {
      return NextResponse.json({ error: 'Se requiere el rol de administrador' }, { status: 403 });
    }

    const token = await createAdminToken(user);
    const response = NextResponse.json({ success: true, user: { nombre: user.Nombre, role: user.Calificacion } });
    response.cookies.set(getAdminCookie(token));
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
