import { NextResponse } from 'next/server';
import { getDbConnection, sql } from '@/lib/db';
import { getCatalogName } from '@/lib/catalog-names';

export async function GET(request, { params }) {
  try {
    const { codigo } = await params;
    const pool = await getDbConnection();
    const result = await pool.request()
      .input('codigo', sql.VarChar, codigo)
      .query('SELECT Codigo, Familia, Rubro, Marca, Linea, Descripcion, Detalles, Url1, Url2 FROM Productos WHERE Codigo = @codigo AND Discontinuado = 0');
    
    if (result.recordset.length === 0) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    
    const product = result.recordset[0];
    return NextResponse.json({ product: { ...product, displayName: getCatalogName(product.Codigo, product.Descripcion) } });
  } catch (error) {
    console.error('Error fetching product details:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
