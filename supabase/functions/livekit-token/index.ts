// Issues a short-lived LiveKit token for the voice call in a "Read together" room.
// Only signed-in members of the room get one.
//
// Deploy:   supabase functions deploy livekit-token
// Secrets:  supabase secrets set LIVEKIT_API_KEY=… LIVEKIT_API_SECRET=…
import { createClient } from 'npm:@supabase/supabase-js@2';
import { AccessToken } from 'npm:livekit-server-sdk@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'Sign in first' }, 401);

  // Acts as the caller, so row-level security decides what they can see.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Sign in first' }, 401);
  const user = userData.user;

  const { code } = await req.json().catch(() => ({ code: null }));
  if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code)) return json({ error: 'Bad room code' }, 400);

  const { data: room } = await supabase.from('rooms').select('id, code, expires_at').eq('code', code).maybeSingle();
  if (!room || new Date(room.expires_at) < new Date()) return json({ error: 'Room not found' }, 404);
  const { data: member } = await supabase
    .from('room_members')
    .select('name, banned')
    .eq('room_id', room.id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!member || member.banned) return json({ error: 'Not a member of this room' }, 403);

  const token = new AccessToken(Deno.env.get('LIVEKIT_API_KEY')!, Deno.env.get('LIVEKIT_API_SECRET')!, {
    identity: user.id,
    name: member.name ?? 'Friend',
    ttl: '3h',
  });
  token.addGrant({ room: `room-${code}`, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: false });

  return json({ token: await token.toJwt(), url: Deno.env.get('LIVEKIT_URL') });
});
