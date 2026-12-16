import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { remoteDb } from './remote-db.js';

// Jua's database. With JUA_API_URL and JUA_INTERNAL_KEY set (after the move to Cloudflare), it is
// D1 through the web app's internal API; otherwise Supabase with the service-role key. Same calls.
const apiUrl = process.env.JUA_API_URL;
const apiKey = process.env.JUA_INTERNAL_KEY;
export const onCloudflare = Boolean(apiUrl && apiKey);

function make(): SupabaseClient {
  if (onCloudflare) return remoteDb(apiUrl!, apiKey!) as unknown as SupabaseClient;
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Set JUA_API_URL and JUA_INTERNAL_KEY (or SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) for the agent worker.');
  }
  // Service-role client: the agent worker is a trusted backend process, so it bypasses RLS by design.
  return createClient(url, serviceRoleKey);
}
export const supabase = make();

export async function logConnectionEvent(
  sessionRoomName: string,
  eventType: 'connected' | 'dropped' | 'reconnected' | 'heartbeat',
) {
  const { data: session } = await supabase
    .from('classroom_sessions')
    .select('id')
    .eq('room_name', sessionRoomName)
    .maybeSingle();

  if (!session) return; // room not yet linked to a session row — nothing to log against

  await supabase.from('session_connection_events').insert({
    session_id: session.id,
    event_type: eventType,
  });
}
