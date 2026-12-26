import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getAdminErrorResponse } from '@/lib/admin-session';
import { getProductImagePaths } from '@/lib/product-image-paths';
import { getProductImageType } from '@/lib/product-image-type';

const maxImageBytes = 10 * 1024 * 1024;

export async function POST(request) {
  const authError = await getAdminErrorResponse(request);
  if (authError) return authError;

  try {
    const data = await request.formData().catch(() => null);
    const file = data?.get('file');
    const codes = data?.get('codigos');

    if (!(file instanceof File) || typeof codes !== 'string' || file.size === 0) {
      return NextResponse.json({ error: 'Faltan datos de archivo o códigos' }, { status: 400 });
    }
    if (file.size > maxImageBytes) {
      return NextResponse.json({ error: 'La imagen supera el límite de 10 MB' }, { status: 413 });
    }

    let targets;
    try {
      targets = getProductImagePaths(JSON.parse(codes));
    } catch {
      // Invalid JSON receives the same response as invalid codes.
    }
    if (!targets) {
      return NextResponse.json({ error: 'Códigos inválidos' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (getProductImageType(buffer) !== file.type) {
      return NextResponse.json({ error: 'Seleccioná una imagen JPEG, PNG o WebP válida' }, { status: 415 });
    }

    await mkdir(targets.directory, { recursive: true });
    for (const target of targets.paths) {
      const temporary = path.join(targets.directory, `.${randomUUID()}.tmp`);
      try {
        await writeFile(temporary, buffer, { flag: 'wx' });
        await rename(temporary, target);
      } finally {
        await rm(temporary, { force: true });
      }
    }

    return NextResponse.json({ success: true, message: 'Imágenes subidas correctamente' });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Error al subir la imagen' }, { status: 500 });
  }
}
