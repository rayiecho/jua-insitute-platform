import { remoteDb } from './remote-db.js';

// Jua's database (Cloudflare D1) through the web app's internal API (JUA_API_URL, JUA_INTERNAL_KEY,
// set with `lk agent update-secrets`). Same calls as before: db.from('table').select(…).eq(…), db.rpc(…).
const apiUrl = process.env.JUA_API_URL;
const apiKey = process.env.JUA_INTERNAL_KEY;
if (!apiUrl || !apiKey) throw new Error('JUA_API_URL and JUA_INTERNAL_KEY must be set for the agent worker.');

export const db = remoteDb(apiUrl, apiKey);

export async function logConnectionEvent(sessionRoomName: string, eventType: 'connected' | 'dropped' | 'reconnected' | 'heartbeat') {
  const { data: session } = await db.from('classroom_sessions').select('id').eq('room_name', sessionRoomName).maybeSingle();
  if (!session) return; // room not yet linked to a session row — nothing to log against
  await db.from('session_connection_events').insert({ session_id: session.id, event_type: eventType });
}
