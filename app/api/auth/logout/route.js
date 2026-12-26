import { NextResponse } from 'next/server';
import { getAdminCookie } from '@/lib/admin-session';

export async function POST() {
  const response = new NextResponse(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store' },
  });
  response.cookies.set(getAdminCookie('', 0));
  return response;
}
