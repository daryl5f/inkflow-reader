import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

export interface SpeakOptions {
  rate: number;
  pitch: number;
  language?: string;
  onDone?: () => void;
  onError?: () => void;
}

function detectLanguage(text: string): string {
  const cjkCount = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  return cjkCount >= Math.min(4, text.length * 0.15) ? 'zh-CN' : 'en-US';
}

export function stopSpeaking(): void {
  try {
    Speech.stop();
  } catch {
    // Ignore stop errors if speech engine wasn't active
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function speakText(text: string, options: SpeakOptions): void {
  const clean = text.trim();
  if (!clean) {
    options.onDone?.();
    return;
  }

  stopSpeaking();

  const lang = options.language ?? detectLanguage(clean);

  try {
    Speech.speak(clean, {
      language: lang,
      rate: options.rate,
      pitch: options.pitch,
      onDone: options.onDone,
      onError: () => {
        options.onError?.();
      },
    });
  } catch {
    options.onError?.();
  }
}
