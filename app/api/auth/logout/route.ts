import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '../../../../lib/auth';
import { revokeSessionFromRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  await revokeSessionFromRequest(req, true);
  const res = NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' },
    }
  );
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: process.env.NODE_ENV === 'production',
  });
  return res;
}
