import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';

import { supabase } from '@/lib/supabase';
import { useApp } from '@/lib/store';

/**
 * "Read together": a small private room, joined by a 6-letter code, where everyone sees the
 * same chapter and the leader's verse. Rooms live in Postgres (see the sync_and_rooms
 * migration); the live part is a private Supabase Realtime channel `room:<CODE>` that
 * only members can use.
 */
export type Room = { id: string; code: string; host_id: string; book: number; chapter: number; expires_at: string };
export type Position = { book: number; chapter: number; verse: number };
export type Peer = { id: string; name: string };
export type Chat = { id: string; by: string; name: string; text: string; at: number };
export type Reaction = { id: string; by: string; kind: ReactionKind };
export type ReactionKind = 'pray' | 'heart' | 'amen';

const client = () => {
  if (!supabase) throw new Error('Read together needs accounts. Connect Supabase first.');
  return supabase;
};

export async function createRoom(book: number, chapter: number, name: string): Promise<Room> {
  const { data, error } = await client().rpc('create_room', { p_book: book, p_chapter: chapter, p_name: name });
  if (error) throw error;
  return data as Room;
}

export async function joinRoom(code: string, name: string): Promise<Room> {
  const { data, error } = await client().rpc('join_room', { p_code: code.trim().toUpperCase(), p_name: name });
  if (error) throw error;
  return data as Room;
}

export async function reportPeer(reportedId: string, roomCode: string, reason: string) {
  const s = client();
  const { data } = await s.auth.getUser();
  if (!data.user) return;
  await s.from('reports').insert({ reporter_id: data.user.id, reported_id: reportedId, room_code: roomCode, reason });
}

/** Asks the server for a voice-call token for this room (see supabase/functions/livekit-token). */
export async function voiceToken(code: string): Promise<{ token: string; url: string }> {
  const { data, error } = await client().functions.invoke('livekit-token', { body: { code } });
  if (error) throw error;
  return data as { token: string; url: string };
}

// A light filter for chat. Rooms are invite-only, but App Store rules still ask for one.
const BAD = /\b(fuck\w*|shit\w*|bitch\w*|cunt\w*|dick\w*|asshole\w*|bastard\w*|whore\w*|slut\w*|nigg\w*|fag\w*|retard\w*)\b/gi;
export const cleanText = (t: string) => t.replace(BAD, (w) => w[0] + '•'.repeat(w.length - 1)).slice(0, 280);

type Me = { id: string; name: string };

/** Live state of a room: who's here, who leads, where they are, plus chat and reactions. */
export function useRoomChannel(room: Room | null, me: Me | null) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [leader, setLeader] = useState<string | null>(room?.host_id ?? null);
  const [position, setPosition] = useState<Position | null>(room ? { book: room.book, chapter: room.chapter, verse: 1 } : null);
  const [chat, setChat] = useState<Chat[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [status, setStatus] = useState<'connecting' | 'live' | 'offline' | 'removed'>('connecting');
  const channel = useRef<RealtimeChannel | null>(null);
  const latest = useRef({ leader, position });
  useEffect(() => {
    latest.current = { leader, position };
  });
  const blocked = useApp((s) => s.blocked);

  useEffect(() => {
    if (!room || !me || !supabase) return;
    const s = supabase;
    let closed = false;
    const ch = s.channel(`room:${room.code}`, {
      config: { private: true, broadcast: { self: false }, presence: { key: me.id } },
    });
    channel.current = ch;

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState<{ name: string }>();
      setPeers(Object.entries(state).map(([id, metas]) => ({ id, name: metas[0]?.name ?? 'Friend' })));
    })
      .on('broadcast', { event: 'pos' }, ({ payload }) => setPosition(payload as Position))
      .on('broadcast', { event: 'lead' }, ({ payload }) => setLeader((payload as { to: string }).to))
      .on('broadcast', { event: 'chat' }, ({ payload }) => setChat((c) => [...c.slice(-80), payload as Chat]))
      .on('broadcast', { event: 'react' }, ({ payload }) => {
        const r = payload as Reaction;
        setReactions((all) => [...all.slice(-12), r]);
      })
      .on('broadcast', { event: 'hello' }, () => {
        // Someone just arrived: whoever leads tells them where we are.
        const { leader: lead, position: pos } = latest.current;
        if (lead === me.id && pos) {
          ch.send({ type: 'broadcast', event: 'pos', payload: pos });
          ch.send({ type: 'broadcast', event: 'lead', payload: { to: me.id } });
        }
      })
      .on('broadcast', { event: 'remove' }, ({ payload }) => {
        if ((payload as { id: string }).id === me.id) {
          setStatus('removed');
          ch.unsubscribe();
        }
      });

    (async () => {
      await s.realtime.setAuth();
      if (closed) return;
      ch.subscribe(async (st) => {
        if (st === 'SUBSCRIBED') {
          setStatus('live');
          await ch.track({ name: me.name });
          ch.send({ type: 'broadcast', event: 'hello', payload: {} });
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') setStatus('offline');
      });
    })();

    return () => {
      closed = true;
      channel.current = null;
      s.removeChannel(ch);
    };
  }, [room, me]);

  const send = (event: string, payload: object) => channel.current?.send({ type: 'broadcast', event, payload });
  const isLeader = !!me && leader === me.id;

  return {
    status,
    peers,
    leader,
    isLeader,
    position,
    chat: chat.filter((m) => !blocked[m.by]),
    reactions: reactions.filter((r) => !blocked[r.by]),
    /** Leader only: move everyone to a verse (or chapter). */
    goTo(pos: Position) {
      if (!isLeader) return;
      setPosition(pos);
      send('pos', pos);
    },
    passLead(to: string) {
      if (!isLeader) return;
      setLeader(to);
      send('lead', { to });
    },
    /** Anyone can take the lead back if the leader has left the room. */
    takeLead() {
      if (!me || peers.some((p) => p.id === leader)) return;
      setLeader(me.id);
      send('lead', { to: me.id });
      if (position) send('pos', position);
    },
    say(text: string) {
      if (!me || !text.trim()) return;
      const msg: Chat = { id: `${Date.now()}${Math.random()}`, by: me.id, name: me.name, text: cleanText(text.trim()), at: Date.now() };
      setChat((c) => [...c.slice(-80), msg]);
      send('chat', msg);
    },
    react(kind: ReactionKind) {
      if (!me) return;
      const r: Reaction = { id: `${Date.now()}${Math.random()}`, by: me.id, kind };
      setReactions((all) => [...all.slice(-12), r]);
      send('react', r);
    },
    /** Host only: removes someone (they're banned from rejoining) and tells their app to leave. */
    async remove(id: string) {
      if (!room || !supabase) return;
      await supabase.from('room_members').update({ banned: true }).match({ room_id: room.id, user_id: id });
      send('remove', { id });
    },
  };
}
