import { NextResponse } from 'next/server';
import { getVerifiedSessionWithUser } from '../../../../lib/serverAuth';
import { SESSION_COOKIE_NAME } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Server-authoritative session endpoint for frontend Web & Mobile apps.
 * Validates the HttpOnly cookie (or Bearer token) against MongoDB RevokedToken + tokenVersion.
 */
export async function GET(req: Request) {
  const verified = await getVerifiedSessionWithUser(req);

  if (!verified) {
    const res = NextResponse.json(
      { authenticated: false, user: null },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          Pragma: 'no-cache',
        },
      }
    );
    // Automatically clear stale/revoked browser cookie if present
    if (req.headers.get('cookie')?.includes(`${SESSION_COOKIE_NAME}=`)) {
      res.cookies.delete(SESSION_COOKIE_NAME);
    }
    return res;
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: verified.user,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
      },
    }
  );
}
