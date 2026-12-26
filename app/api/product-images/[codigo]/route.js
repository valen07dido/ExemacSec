import { readFile } from 'node:fs/promises';
import { getProductImagePaths } from '@/lib/product-image-paths';
import { getProductImageType } from '@/lib/product-image-type';

const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export async function GET(_request, { params }) {
  const { codigo } = await params;
  const targets = getProductImagePaths([codigo]);
  if (!targets) return new Response(null, { status: 404, headers });

  try {
    const image = await readFile(targets.paths[0]);
    const type = getProductImageType(image);
    if (!type) return new Response(null, { status: 404, headers });

    return new Response(image, {
      headers: { ...headers, 'Content-Type': type },
    });
  } catch (error) {
    if (error.code === 'ENOENT') return new Response(null, { status: 404, headers });

    console.error('Error reading product image:', error);
    return new Response(null, { status: 500, headers });
  }
}
