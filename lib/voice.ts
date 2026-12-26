import type { ComponentType } from 'react';

export type VoiceCallProps = {
  code: string;
  micOn: boolean;
  /** User ids currently speaking, so the room can show who's talking. */
  onSpeaking: (ids: string[]) => void;
  onError: (message: string) => void;
};

/**
 * Voice in Read Together is off in v1: the LiveKit packages and the microphone permission
 * were removed so the store build asks for nothing it doesn't use. To bring it back, reinstall
 * @livekit/react-native, @livekit/react-native-webrtc, @livekit/react-native-expo-plugin,
 * @config-plugins/react-native-webrtc and livekit-client, restore components/voice-call.tsx
 * from git history, add the plugins and NSMicrophoneUsageDescription to app.json, and load it here.
 */
export const voiceSupported = false;
export const VoiceCall: ComponentType<VoiceCallProps> | null = null;
