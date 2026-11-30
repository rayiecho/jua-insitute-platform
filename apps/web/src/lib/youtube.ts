import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Posting lesson videos to the Jua YouTube channel, straight from the website (no separate
 * worker). Staff connect the channel once (Admin → Videos → Connect YouTube); the long-lived
 * login it returns is kept in app_integrations (server only).
 *
 * Needs Cloudflare secrets YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET (a Google OAuth
 * client with the YouTube Data API enabled). If the Google app stays in "Testing", Google
 * expires the login after 7 days; set it to "In production" to keep it.
 */

export const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly';

export type YouTubeConnection = { refresh_token: string; channel_id: string | null; channel_title: string | null; connected_by: string | null };

export function youtubeConfigured() {
  return Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET);
}

export async function getConnection(admin: SupabaseClient): Promise<YouTubeConnection | null> {
  const { data, error } = await admin.from('app_integrations').select('value').eq('key', 'youtube').maybeSingle();
  if (error || !data) return null;
  return data.value as YouTubeConnection;
}

async function accessToken(refreshToken: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.YOUTUBE_CLIENT_ID!,
      client_secret: process.env.YOUTUBE_CLIENT_SECRET!,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; error?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    const expired = data.error === 'invalid_grant';
    throw new Error(expired ? 'The YouTube connection has expired. Press "Connect YouTube" again.' : `YouTube sign-in failed: ${data.error_description ?? data.error ?? res.status}`);
  }
  return data.access_token;
}

/** Exchanges the code Google returns after "Connect YouTube" and looks up the channel name. */
export async function exchangeCode(code: string, redirectUri: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.YOUTUBE_CLIENT_ID!,
      client_secret: process.env.YOUTUBE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; error_description?: string; error?: string };
  if (!res.ok || !data.access_token) throw new Error(data.error_description ?? data.error ?? `Google returned ${res.status}`);
  if (!data.refresh_token) throw new Error('Google did not return a lasting login. Remove Jua from your Google account’s third-party access, then connect again.');

  const ch = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { Authorization: `Bearer ${data.access_token}` } });
  const chData = (await ch.json().catch(() => ({}))) as { items?: { id: string; snippet?: { title?: string } }[] };
  const channel = chData.items?.[0];
  if (!channel) throw new Error('This Google account has no YouTube channel. Choose the account (or brand account) that owns the Jua channel.');
  return { refresh_token: data.refresh_token, channel_id: channel.id, channel_title: channel.snippet?.title ?? null };
}

/**
 * Uploads an mp4 that is already stored online (our Supabase storage) to YouTube. Returns the watch URL.
 */
export async function uploadFromUrl(
  conn: YouTubeConnection,
  opts: { videoUrl: string; title: string; description: string; privacy: 'public' | 'unlisted' | 'private'; tags?: string[] },
) {
  const token = await accessToken(conn.refresh_token);
  // Lesson videos are a few MB (the bucket caps files at 50 MB), well within a Worker's memory.
  const source = await fetch(opts.videoUrl);
  if (!source.ok) throw new Error(`Could not read the video file (${source.status}).`);
  const bytes = await source.arrayBuffer();
  const length = String(bytes.byteLength);

  const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'video/mp4',
      'X-Upload-Content-Length': length,
    },
    body: JSON.stringify({
      snippet: { title: opts.title.slice(0, 100), description: opts.description.slice(0, 4900), categoryId: '27', tags: opts.tags ?? [], defaultLanguage: 'en' },
      status: { privacyStatus: opts.privacy, selfDeclaredMadeForKids: false },
    }),
  });
  if (!init.ok) {
    const text = await init.text();
    if (text.includes('quotaExceeded')) throw new Error('YouTube’s daily upload limit is reached. Try again tomorrow.');
    if (text.includes('uploadLimitExceeded')) throw new Error('This channel has reached its upload limit for now. Try again later.');
    throw new Error(`YouTube did not accept the upload (${init.status}): ${text.slice(0, 200)}`);
  }
  const session = init.headers.get('location');
  if (!session) throw new Error('YouTube did not return an upload address.');

  const put = await fetch(session, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: bytes });
  const data = (await put.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!put.ok || !data.id) throw new Error(`YouTube upload failed: ${data.error?.message ?? put.status}`);
  return `https://www.youtube.com/watch?v=${data.id}`;
}
