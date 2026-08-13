import { useCallback, useState } from 'react';
import {
  ensureMicPermission,
  startListening,
  stopListening,
  transcribeAudio,
  type VoiceStatus,
} from '../services/voice/voiceService';

export function useVoiceInput() {
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const begin = useCallback(async () => {
    setError(null);
    const granted = await ensureMicPermission();
    if (!granted) {
      setError('Microphone permission is required for voice coaching.');
      return false;
    }
    await startListening();
    setStatus('listening');
    return true;
  }, []);

  const finish = useCallback(async (): Promise<string | null> => {
    setStatus('transcribing');
    try {
      const uri = await stopListening();
      if (!uri) {
        setStatus('idle');
        return null;
      }
      const text = await transcribeAudio(uri);
      setStatus('idle');
      return text;
    } catch (e) {
      setStatus('idle');
      setError(e instanceof Error ? e.message : 'Voice capture failed');
      return null;
    }
  }, []);

  const cancel = useCallback(async () => {
    await stopListening().catch(() => undefined);
    setStatus('idle');
  }, []);

  return { status, error, begin, finish, cancel, setStatus };
}
