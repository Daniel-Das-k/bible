import { isRunningInExpoGo } from 'expo';
import type { ComponentType } from 'react';
import { Platform } from 'react-native';

export type VoiceCallProps = {
  code: string;
  micOn: boolean;
  /** User ids currently speaking, so the room can show who's talking. */
  onSpeaking: (ids: string[]) => void;
  onError: (message: string) => void;
};

/**
 * Voice needs LiveKit's native WebRTC code, so it works in the real app (a development or
 * App Store build) but not in Expo Go or on the web. Everything else in a room still works there.
 */
export const voiceSupported = Platform.OS !== 'web' && !isRunningInExpoGo();

/** Loaded only when supported, so Expo Go never touches the native module. */
export const VoiceCall: ComponentType<VoiceCallProps> | null = voiceSupported
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('@/components/voice-call').VoiceCall as ComponentType<VoiceCallProps>)
  : null;
