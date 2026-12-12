import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { YOUTUBE_SCOPE, youtubeConfigured } from '@/lib/youtube';

/** Staff: send the browser to Google to give Jua permission to upload to the channel. */
export async function GET(request: Request) {
  const { denied } = await requireAdmin('content');
  if (denied) return denied;
  const { origin } = new URL(request.url);
  if (!youtubeConfigured()) return NextResponse.redirect(`${origin}/admin/videos?youtube=not-configured`);

  const state = crypto.randomUUID();
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: process.env.YOUTUBE_CLIENT_ID!,
    redirect_uri: `${origin}/api/admin/youtube/callback`,
    response_type: 'code',
    scope: YOUTUBE_SCOPE,
    access_type: 'offline', // a lasting login, so staff connect once
    prompt: 'consent select_account', // always return a lasting login; let staff pick the channel's account
    include_granted_scopes: 'true',
    state,
  }).toString();

  const res = NextResponse.redirect(url.toString());
  res.cookies.set('yt_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/api/admin/youtube', maxAge: 600 });
  return res;
}
