import { NextResponse } from 'next/server';
import { unlink } from 'node:fs/promises';
import { getAdminErrorResponse } from '@/lib/admin-session';
import { getProductImagePaths } from '@/lib/product-image-paths';

export async function POST(request) {
  const authError = await getAdminErrorResponse(request);
  if (authError) return authError;

  try {
    const body = await request.json().catch(() => null);
    const targets = getProductImagePaths(body?.codigos);
    if (!targets) {
      return NextResponse.json({ error: 'Códigos inválidos' }, { status: 400 });
    }

    let deleted = 0;
    for (const target of targets.paths) {
      try {
        await unlink(target);
        deleted++;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }

    return NextResponse.json({ success: true, deleted });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json({ error: 'Error al eliminar la imagen' }, { status: 500 });
  }
}
