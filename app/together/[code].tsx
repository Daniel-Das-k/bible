import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { SIZE_SCALE } from '@/components/reading';
import { PrimaryButton } from '@/components/ui';
import { VerseRow } from '@/components/verse-row';
import { friendlyError, useAuth } from '@/lib/auth';
import { BOOKS, getChapter } from '@/lib/bible';
import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { joinRoom, reportPeer, useRoomChannel, type Peer, type ReactionKind, type Room } from '@/lib/together';
import { VoiceCall, voiceSupported } from '@/lib/voice';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

const REACTIONS: { kind: ReactionKind; label: string }[] = [
  { kind: 'pray', label: '🙏' },
  { kind: 'heart', label: '❤️' },
  { kind: 'amen', label: 'Amen' },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** A live "Read together" room: one chapter, the leader's verse lit for everyone, voice, reactions and chat. */
export default function TogetherRoom() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const code = String(useLocalSearchParams<{ code: string }>().code ?? '').toUpperCase();
  const { session, loading } = useAuth();
  const translation = useApp((s) => s.translation);
  const scale = SIZE_SCALE[useApp((s) => s.textSize)];
  const user = session?.user;
  const userId = user?.id;
  const displayName = (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'Friend';
  const me = useMemo(() => (userId ? { id: userId, name: displayName } : null), [userId, displayName]);

  const [room, setRoom] = useState<Room | null>(null);
  const [joinError, setJoinError] = useState('');
  const live = useRoomChannel(room, me);
  const [micOn, setMicOn] = useState(true);
  const [speaking, setSpeaking] = useState<string[]>([]);
  const [voiceError, setVoiceError] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [peerMenu, setPeerMenu] = useState<Peer | null>(null);
  const listRef = useRef<FlatList<{ n: number; text: string }>>(null);

  useEffect(() => {
    if (!me || !code) return;
    joinRoom(code, me.name)
      .then(setRoom)
      .catch((e) => setJoinError(friendlyError(e)));
  }, [code, me]);

  const pos = live.position;
  const verses = pos ? getChapter(translation, pos.book, pos.chapter).map((text, i) => ({ n: i + 1, text })) : [];

  // Follow the leader's verse.
  useEffect(() => {
    if (!pos || pos.verse < 1 || live.isLeader) return;
    const t = setTimeout(() => listRef.current?.scrollToIndex({ index: Math.max(0, pos.verse - 1), viewPosition: 0.3, animated: true }), 60);
    return () => clearTimeout(t);
  }, [pos, live.isLeader]);

  if (!loading && !user) {
    return (
      <Centered>
        <Text style={styles.bigTitle}>Sign in to join this room</Text>
        <PrimaryButton label="Sign in" onPress={() => router.push('/sign-in')} style={{ alignSelf: 'stretch' }} />
      </Centered>
    );
  }
  if (joinError || live.status === 'removed') {
    return (
      <Centered>
        <Text style={styles.bigTitle}>{live.status === 'removed' ? 'You left this room' : 'Couldn’t join'}</Text>
        <Text style={styles.body}>{live.status === 'removed' ? 'The leader removed you from this room.' : joinError}</Text>
        <PrimaryButton label="Back" onPress={() => router.replace('/together')} style={{ alignSelf: 'stretch' }} />
      </Centered>
    );
  }
  if (!room || !pos) {
    return (
      <Centered>
        <ActivityIndicator color={colors.gold} />
      </Centered>
    );
  }

  const meta = BOOKS[pos.book - 1];
  const leaderName = live.peers.find((p) => p.id === live.leader)?.name;
  const leaderHere = live.peers.some((p) => p.id === live.leader);
  const go = (delta: number) => {
    let { book, chapter } = pos;
    chapter += delta;
    if (chapter < 1) {
      if (book === 1) return;
      book -= 1;
      chapter = BOOKS[book - 1].chapters;
    } else if (chapter > meta.chapters) {
      if (book === 66) return;
      book += 1;
      chapter = 1;
    }
    haptic.tap();
    live.goTo({ book, chapter, verse: 1 });
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const invite = () =>
    Share.share({ message: `Read ${meta.name} ${pos.chapter} with me in Scarlet Thread. Room code: ${code}\nscarletthread://together/${code}` });

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {VoiceCall && <VoiceCall code={code} micOn={micOn} onSpeaking={setSpeaking} onError={setVoiceError} />}

      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Leave room" style={styles.leave}>
          <Icon name="chevron-left" size={24} color={colors.read} strokeWidth={2} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.barTitle}>
            {meta.name} {pos.chapter}
          </Text>
          <Text style={styles.barSub} numberOfLines={1}>
            {live.status === 'live'
              ? live.isLeader
                ? 'You’re leading · tap a verse to bring everyone there'
                : leaderHere
                  ? `Following ${leaderName}`
                  : 'The leader stepped out'
              : live.status === 'offline'
                ? 'Reconnecting…'
                : 'Connecting…'}
          </Text>
        </View>
        <Pressable onPress={invite} style={styles.codeChip} accessibilityLabel={`Invite people. Room code ${code}`}>
          <Text style={styles.codeText}>{code}</Text>
          <Icon name="share" size={14} color={colors.gold} />
        </Pressable>
      </View>

      <View style={styles.people}>
        {live.peers.map((p) => {
          const talking = speaking.includes(p.id);
          return (
            <Pressable key={p.id} onPress={() => p.id !== me?.id && setPeerMenu(p)} style={styles.person} accessibilityLabel={p.name}>
              <View style={[styles.avatar, talking && styles.avatarTalking, p.id === live.leader && styles.avatarLeader]}>
                <Text style={styles.avatarText}>{initials(p.name)}</Text>
              </View>
              <Text style={styles.personName} numberOfLines={1}>
                {p.id === me?.id ? 'You' : p.name.split(' ')[0]}
              </Text>
            </Pressable>
          );
        })}
        {!leaderHere && !live.isLeader && live.status === 'live' && (
          <Pressable onPress={live.takeLead} style={styles.takeLead}>
            <Text style={styles.takeLeadText}>Lead</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={verses}
        keyExtractor={(v) => `${pos.book}:${pos.chapter}:${v.n}`}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        onScrollToIndexFailed={(e) => listRef.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: true })}
        renderItem={({ item }) => (
          <VerseRow
            book={pos.book}
            chapter={pos.chapter}
            n={item.n}
            text={item.text}
            scale={scale}
            lit={item.n === pos.verse}
            marker={item.n === pos.verse && leaderName ? (live.isLeader ? 'YOU' : initials(leaderName)) : undefined}
            onPress={() => {
              if (!live.isLeader) return;
              haptic.tap();
              live.goTo({ ...pos, verse: item.n });
            }}
          />
        )}
        ListFooterComponent={
          live.isLeader ? (
            <View style={styles.chapterNav}>
              <Pressable onPress={() => go(-1)} style={styles.navBtn}>
                <Icon name="chevron-left" size={16} color={colors.gold} strokeWidth={2} />
                <Text style={styles.navText}>Previous</Text>
              </Pressable>
              <Pressable onPress={() => go(1)} style={styles.navBtn}>
                <Text style={styles.navText}>Next chapter</Text>
                <Icon name="chevron-right" size={16} color={colors.gold} strokeWidth={2} />
              </Pressable>
            </View>
          ) : undefined
        }
      />

      <FloatingReactions reactions={live.reactions} />

      <View style={[styles.dock, { paddingBottom: insets.bottom + 10 }]}>
        {voiceSupported ? (
          <Pressable
            onPress={() => {
              haptic.tap();
              setMicOn(!micOn);
            }}
            style={[styles.mic, !micOn && styles.micOff]}
            accessibilityLabel={micOn ? 'Mute' : 'Unmute'}>
            <Icon name={micOn ? 'mic' : 'mic-off'} size={20} color={micOn ? colors.onGold : colors.read} />
          </Pressable>
        ) : null}
        <View style={styles.reactions}>
          {REACTIONS.map((r) => (
            <Pressable
              key={r.kind}
              onPress={() => {
                haptic.medium();
                live.react(r.kind);
              }}
              style={styles.reactBtn}
              accessibilityLabel={`Send ${r.kind}`}>
              <Text style={r.kind === 'amen' ? styles.amenText : styles.emoji}>{r.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setChatOpen(true)} style={styles.chatBtn} accessibilityLabel="Open chat">
          <Icon name="send" size={18} color={colors.gold} />
          {live.chat.length > 0 && <View style={styles.chatDot} />}
        </Pressable>
      </View>
      {(!!voiceError || !voiceSupported) && (
        <Text style={[styles.voiceNote, { bottom: insets.bottom + 74 }]}>
          {voiceError ? `Voice: ${voiceError}` : 'Voice works in the iPhone app. Use chat and reactions here.'}
        </Text>
      )}

      <ChatSheet open={chatOpen} onClose={() => setChatOpen(false)} messages={live.chat} me={me?.id} onSend={live.say} />
      <PeerSheet
        peer={peerMenu}
        onClose={() => setPeerMenu(null)}
        canLead={live.isLeader}
        canRemove={room.host_id === me?.id}
        onLead={(p) => live.passLead(p.id)}
        onRemove={(p) => live.remove(p.id)}
        onReport={(p) => reportPeer(p.id, code, 'Reported from Read together')}
      />
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return <View style={styles.centered}>{children}</View>;
}

/** Reactions float up and fade, so the room feels alive without getting in the way. */
function FloatingReactions({ reactions }: { reactions: { id: string; kind: ReactionKind }[] }) {
  const styles = useStyles();
  const [shown, setShown] = useState<{ id: string; kind: ReactionKind; x: number }[]>([]);
  const seen = useRef(new Set<string>());

  useEffect(() => {
    const fresh = reactions.filter((r) => !seen.current.has(r.id));
    if (!fresh.length) return;
    fresh.forEach((r) => seen.current.add(r.id));
    const add = fresh.map((r) => ({ ...r, x: 20 + Math.random() * 60 }));
    setShown((s) => [...s, ...add]);
    const t = setTimeout(() => setShown((s) => s.filter((x) => !add.some((a) => a.id === x.id))), 2200);
    return () => clearTimeout(t);
  }, [reactions]);

  return (
    <View style={styles.floatLayer} pointerEvents="none">
      {shown.map((r) => (
        <Animated.Text key={r.id} entering={ZoomIn.springify()} exiting={FadeOut.duration(500)} style={[styles.float, { left: `${r.x}%` }]}>
          {r.kind === 'pray' ? '🙏' : r.kind === 'heart' ? '❤️' : 'Amen'}
        </Animated.Text>
      ))}
    </View>
  );
}

function ChatSheet({
  open,
  onClose,
  messages,
  me,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  messages: { id: string; by: string; name: string; text: string }[];
  me?: string;
  onSend: (t: string) => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  if (!open) return null;
  const send = () => {
    onSend(text);
    setText('');
  };
  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close chat" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <Text style={styles.sheetTitle}>Chat</Text>
          <FlatList
            data={[...messages].reverse()}
            inverted
            keyExtractor={(m) => m.id}
            style={{ maxHeight: 320 }}
            ListEmptyComponent={<Text style={styles.body}>Share a thought, a prayer request, or what stood out to you.</Text>}
            renderItem={({ item }) => (
              <View style={[styles.msg, item.by === me && styles.msgMine]}>
                {item.by !== me && <Text style={styles.msgName}>{item.name}</Text>}
                <Text style={styles.msgText}>{item.text}</Text>
              </View>
            )}
          />
          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message"
              placeholderTextColor={colors.faint}
              selectionColor={colors.gold}
              maxLength={280}
              onSubmitEditing={send}
              returnKeyType="send"
              style={styles.input}
            />
            <Pressable onPress={send} style={styles.sendBtn} accessibilityLabel="Send">
              <Icon name="send" size={18} color={colors.onGold} filled />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function PeerSheet({
  peer,
  onClose,
  canLead,
  canRemove,
  onLead,
  onRemove,
  onReport,
}: {
  peer: Peer | null;
  onClose: () => void;
  canLead: boolean;
  canRemove: boolean;
  onLead: (p: Peer) => void;
  onRemove: (p: Peer) => void;
  onReport: (p: Peer) => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const blocked = useApp((s) => (peer ? !!s.blocked[peer.id] : false));
  const [done, setDone] = useState('');
  if (!peer) return null;
  const close = () => {
    setDone('');
    onClose();
  };
  const toggleBlock = () => {
    const app = useApp.getState();
    const next = { ...app.blocked };
    if (blocked) delete next[peer.id];
    else next[peer.id] = peer.name;
    app.set({ blocked: next });
    setDone(blocked ? `${peer.name} is unblocked.` : `You won’t see ${peer.name}’s messages or reactions.`);
  };
  const rows: { label: string; danger?: boolean; run: () => void }[] = [
    ...(canLead ? [{ label: 'Pass the lead', run: () => (onLead(peer), close()) }] : []),
    { label: blocked ? 'Unblock' : 'Block', run: toggleBlock },
    {
      label: 'Report',
      danger: true,
      run: () => {
        onReport(peer);
        setDone('Thanks for telling us. We’ll look into it.');
      },
    },
    ...(canRemove ? [{ label: 'Remove from room', danger: true, run: () => (onRemove(peer), close()) }] : []),
  ];
  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.sheetTitle}>{peer.name}</Text>
        {done ? <Text style={[styles.body, { color: colors.gold }]}>{done}</Text> : null}
        {rows.map((r) => (
          <Pressable key={r.label} onPress={r.run} style={styles.peerRow}>
            <Text style={[styles.peerRowText, r.danger && { color: colors.wrong }]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.page },
  centered: { flex: 1, backgroundColor: colors.page, justifyContent: 'center', alignItems: 'center', padding: layout.gutter, gap: 14 },
  bigTitle: { fontFamily: fonts.read, fontSize: 26, color: colors.text, textAlign: 'center' },
  body: { fontFamily: fonts.ui, fontSize: 14.5, lineHeight: 21, color: colors.quiet, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, paddingHorizontal: 14 },
  leave: { width: 32, height: 32, justifyContent: 'center' },
  barTitle: { fontFamily: fonts.read, fontSize: 19, color: colors.text },
  barSub: { fontFamily: fonts.ui, fontSize: 12.5, color: colors.gold, marginTop: 1 },
  codeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.goldSoft,
  },
  codeText: { fontFamily: fonts.uiSemi, fontSize: 13, letterSpacing: 1.5, color: colors.gold },
  people: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: layout.gutter, paddingBottom: 12, flexWrap: 'wrap' },
  person: { alignItems: 'center', gap: 4, width: 52 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.raised,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLeader: { borderColor: colors.gold },
  avatarTalking: { borderColor: colors.right, shadowColor: colors.right, shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  avatarText: { fontFamily: fonts.uiSemi, fontSize: 14, color: colors.text },
  personName: { fontFamily: fonts.ui, fontSize: 11.5, color: colors.quiet },
  takeLead: { height: 30, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, borderColor: colors.gold, justifyContent: 'center' },
  takeLeadText: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.gold },
  chapterNav: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: layout.gutter, paddingTop: 24 },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.raised,
  },
  navText: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.gold },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.page,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  mic: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  micOff: { backgroundColor: colors.raised, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  reactions: { flex: 1, flexDirection: 'row', gap: 8 },
  reactBtn: { flex: 1, height: 44, borderRadius: 22, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 20 },
  amenText: { fontFamily: fonts.uiSemi, fontSize: 14, color: colors.gold },
  chatBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  chatDot: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold },
  voiceNote: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: fonts.ui, fontSize: 12, color: colors.faint },
  floatLayer: { position: 'absolute', left: 0, right: 0, bottom: 110, height: 220 },
  float: { position: 'absolute', bottom: 0, fontSize: 34, fontFamily: fonts.uiSemi, color: colors.gold },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    backgroundColor: colors.page,
    borderTopLeftRadius: layout.radius.lg,
    borderTopRightRadius: layout.radius.lg,
    paddingHorizontal: layout.gutter,
    paddingTop: 20,
    gap: 10,
  },
  sheetTitle: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text, marginBottom: 4 },
  msg: { alignSelf: 'flex-start', maxWidth: '82%', backgroundColor: colors.raised, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, marginVertical: 3 },
  msgMine: { alignSelf: 'flex-end', backgroundColor: colors.goldSoft },
  msgName: { fontFamily: fonts.uiMedium, fontSize: 11.5, color: colors.gold, marginBottom: 2 },
  msgText: { fontFamily: fonts.ui, fontSize: 15, lineHeight: 21, color: colors.text },
  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 6 },
  input: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    paddingHorizontal: 16,
    fontFamily: fonts.ui,
    fontSize: 15.5,
    color: colors.text,
    backgroundColor: colors.raised,
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  peerRow: { paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  peerRowText: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text },
}));
