import * as Speech from 'expo-speech';

import type { SpeechAccent, SpeechRate } from '@/types/learning';

export interface SpeakCallbacks {
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (error: Error) => void;
}

export interface SpeakTextOptions extends SpeakCallbacks {
  accent?: SpeechAccent;
  rate?: SpeechRate;
}

/**
 * Stops any ongoing utterance before speaking so repeated taps never queue overlap.
 * Sets `useApplicationAudioSession: false` on iOS to manage playback cleanly.
 */
export async function speakText(
  text: string,
  options: SpeakTextOptions = {},
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }

  const { accent = 'en-US', rate = 1.0, onStart, onDone, onStopped, onError } = options;

  await Speech.stop();
  Speech.speak(trimmed, {
    language: accent,
    rate,
    pitch: 1.0,
    useApplicationAudioSession: false,
    onStart,
    onDone,
    onStopped,
    onError,
  });
}

export async function speakSlow(
  text: string,
  accent: SpeechAccent = 'en-US',
  callbacks: SpeakCallbacks = {},
): Promise<void> {
  await speakText(text, { ...callbacks, accent, rate: 0.75 });
}

export async function stopSpeaking(): Promise<void> {
  await Speech.stop();
}

export async function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}
