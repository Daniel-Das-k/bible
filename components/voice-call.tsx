import { AudioSession, LiveKitRoom, registerGlobals, useLocalParticipant, useSpeakingParticipants } from '@livekit/react-native';
import { useEffect, useState } from 'react';

import { voiceToken } from '@/lib/together';
import type { VoiceCallProps } from '@/lib/voice';

registerGlobals();

/** Audio-only call for a "Read together" room. Renders nothing; it just connects and reports who's speaking. */
export function VoiceCall({ code, micOn, onSpeaking, onError }: VoiceCallProps) {
  const [creds, setCreds] = useState<{ token: string; url: string } | null>(null);

  useEffect(() => {
    let live = true;
    AudioSession.startAudioSession();
    voiceToken(code)
      .then((c) => live && setCreds(c))
      .catch((e: Error) => live && onError(e.message || 'Voice is not available right now.'));
    return () => {
      live = false;
      AudioSession.stopAudioSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (!creds) return null;
  return (
    <LiveKitRoom
      serverUrl={creds.url}
      token={creds.token}
      connect
      audio={micOn}
      video={false}
      onError={(e) => onError(e.message)}>
      <Inside micOn={micOn} onSpeaking={onSpeaking} />
    </LiveKitRoom>
  );
}

function Inside({ micOn, onSpeaking }: { micOn: boolean; onSpeaking: (ids: string[]) => void }) {
  const { localParticipant } = useLocalParticipant();
  const speaking = useSpeakingParticipants();
  const ids = speaking.map((p) => p.identity).join(',');

  useEffect(() => {
    localParticipant.setMicrophoneEnabled(micOn).catch(() => {});
  }, [micOn, localParticipant]);

  useEffect(() => {
    onSpeaking(ids ? ids.split(',') : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  return null;
}
