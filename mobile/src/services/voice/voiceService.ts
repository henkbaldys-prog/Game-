import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import OpenAI from 'openai';
import { appConfig } from '../../config/env';

export type VoiceStatus = 'idle' | 'listening' | 'transcribing' | 'speaking';

let recording: Audio.Recording | null = null;

export async function ensureMicPermission(): Promise<boolean> {
  const permission = await Audio.requestPermissionsAsync();
  return permission.granted;
}

export async function startListening(): Promise<void> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  if (recording) {
    await stopListening().catch(() => undefined);
  }

  const { recording: next } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY,
  );
  recording = next;
}

export async function stopListening(): Promise<string | null> {
  if (!recording) return null;
  try {
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    recording = null;
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    return uri;
  } catch {
    recording = null;
    return null;
  }
}

export async function transcribeAudio(uri: string): Promise<string> {
  if (!appConfig.openaiApiKey || appConfig.isDemoMode) {
    return mockTranscript();
  }

  try {
    const client = new OpenAI({
      apiKey: appConfig.openaiApiKey,
      dangerouslyAllowBrowser: true,
    });

    const response = await fetch(uri);
    const blob = await response.blob();
    const file = new File([blob], 'speech.m4a', { type: 'audio/m4a' });

    const result = await client.audio.transcriptions.create({
      file,
      model: appConfig.whisperModel,
    });

    return result.text.trim();
  } catch {
    return mockTranscript();
  }
}

function mockTranscript(): string {
  const samples = [
    'I keep losing against this boss.',
    'Show me the best craft for my scrap alloy.',
    'Where should I farm primer caps?',
    'What changed in the latest patch?',
  ];
  return samples[Math.floor(Math.random() * samples.length)];
}

export function speak(text: string, onDone?: () => void): void {
  Speech.stop();
  const cleaned = text.replace(/\*\*/g, '').replace(/_/g, '');
  Speech.speak(cleaned, {
    language: 'en-US',
    rate: 1.02,
    pitch: 1.0,
    onDone,
    onStopped: onDone,
  });
}

export function stopSpeaking(): void {
  Speech.stop();
}

export function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}
