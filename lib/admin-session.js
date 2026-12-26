import { SignJWT, jwtVerify } from 'jose';
import { NextResponse } from 'next/server';

const cookieName = 'genesis_admin_token';
const sessionDuration = 8 * 60 * 60;
const tokenOptions = {
  issuer: 'genesis-catalog',
  audience: 'genesis-admin',
};

function getSecret() {
  const configuredSecret = process.env.JWT_SECRET?.trim();
  const key = new TextEncoder().encode(configuredSecret || '');
  return key.length >= 32 ? key : null;
}

export function isAdminRole(role) {
  const configuredRole = process.env.ADMIN_ROLE?.trim();
  return Boolean(configuredRole) && role != null && String(role).trim() === configuredRole;
}

export function getAdminCookie(token, maxAge = sessionDuration) {
  return {
    name: cookieName,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  };
}

export async function createAdminToken(user) {
  const key = getSecret();
  if (!key) throw new Error('JWT_SECRET debe tener al menos 32 bytes');

  return new SignJWT({ role: String(user.Calificacion).trim() })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(tokenOptions.issuer)
    .setAudience(tokenOptions.audience)
    .setSubject(String(user.Id))
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + sessionDuration)
    .sign(key);
}

export async function getAdminAccess(request) {
  const token = request.cookies.get(cookieName)?.value;
  const key = getSecret();
  if (!token || !key) return 401;

  try {
    const { payload } = await jwtVerify(token, key, {
      ...tokenOptions,
      algorithms: ['HS256'],
      requiredClaims: ['exp', 'sub'],
    });
    return isAdminRole(payload.role) ? 200 : 403;
  } catch {
    return 401;
  }
}

export async function getAdminErrorResponse(request) {
  const status = await getAdminAccess(request);
  if (status === 200) return null;

  const error = status === 403 ? 'Se requiere el rol de administrador' : 'Iniciá sesión para continuar';
  return NextResponse.json({ error }, { status });
}
