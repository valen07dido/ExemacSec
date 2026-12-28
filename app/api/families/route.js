import { NextResponse } from 'next/server';
import { getDbConnection } from '@/lib/db';

export async function GET() {
  try {
    const pool = await getDbConnection();
    const [familyRows, categoryRows] = await Promise.all([
      pool.request().query('SELECT Descripcion FROM FamiliasWeb WHERE Mostrar = 1 ORDER BY Descripcion'),
      pool.request().query("SELECT DISTINCT Rubro FROM Productos WHERE Discontinuado = 0 AND Rubro IS NOT NULL AND LTRIM(RTRIM(Rubro)) <> '' ORDER BY Rubro"),
    ]);
    return NextResponse.json({
      families: familyRows.recordset.map(row => row.Descripcion),
      categories: categoryRows.recordset.map(row => row.Rubro),
    });
  } catch (error) {
    console.error('Error fetching families:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
