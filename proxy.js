import { NextResponse } from 'next/server';
import { getAdminAccess, getAdminCookie } from '@/lib/admin-session';

export async function proxy(request) {
  if (request.nextUrl.pathname === '/admin/login' || await getAdminAccess(request) === 200) {
    return NextResponse.next();
  }

  const response = NextResponse.redirect(new URL('/admin/login', request.url));
  response.cookies.set(getAdminCookie('', 0));
  return response;
}

export const config = {
  matcher: ['/admin/:path*'],
};
