import {useEffect, useEffectEvent, useRef, useState} from 'react';
import {startRecording, type Recording} from './services/record';
import {listen, type VoiceResult} from './services/voice';

// The speech service takes clips of up to 30 seconds
const MAX_SECONDS = 30;
// She may pause to think, so it waits this long after she goes quiet
const QUIET_MS = 5000;
const TICK_MS = 100;

type Phase = 'idle' | 'asking' | 'recording' | 'sample' | 'refused' | 'working';

/** One voice note: ask for the microphone, record, stop, and wait for the result. */
export function useVoiceNote(onResult: (result: VoiceResult) => void) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const job = useRef<AbortController | null>(null);
  const isTiming = phase === 'recording' || phase === 'sample';

  const start = async () => {
    job.current?.abort();
    const {signal} = (job.current = new AbortController());
    setSeconds(0);
    setPhase('asking');
    try {
      const started = await startRecording();
      // Cancel, or leaving the page, always turns the microphone off
      signal.addEventListener('abort', started.stop, {once: true});
      if (signal.aborted) return started.stop();
      setRecording(started);
      setPhase('recording');
    } catch {
      if (!signal.aborted) setPhase('refused');
    }
  };

  const cancel = () => {
    job.current?.abort();
    setRecording(null);
    setPhase('idle');
  };

  const stop = async () => {
    if (!isTiming) return;
    job.current?.abort();
    const {signal} = (job.current = new AbortController());
    setRecording(null);
    setPhase('working');
    const result = await listen(signal);
    if (signal.aborted) return;
    setPhase('idle');
    onResult(result);
  };

  const startSample = () => {
    setSeconds(0);
    setPhase('sample');
  };

  const stopByItself = useEffectEvent(stop);
  useEffect(() => {
    if (!isTiming) return;
    const startedAt = performance.now();
    const timer = setInterval(() => {
      const passed = Math.floor((performance.now() - startedAt) / 1000);
      setSeconds(Math.min(passed, MAX_SECONDS));
      if (passed >= MAX_SECONDS) {
        clearInterval(timer);
        void stopByItself();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [isTiming]);

  // Stop by itself when she has spoken and then gone quiet
  useEffect(() => {
    if (!recording) return;
    let room = Infinity; // how loud the room is when nobody speaks
    let voice = 0; // how loud she is when she speaks
    let spokenTicks = 0;
    let lastSpoke = 0;
    const timer = setInterval(() => {
      const loudness = recording.loudness();
      room = Math.min(loudness, room * 1.02);
      voice = Math.max(loudness, voice * 0.99);
      const now = performance.now();
      // Quieter than a quarter of her voice is a fan, a TV or other people, not her
      if (loudness > Math.max(0.003, room * 3, voice * 0.25)) {
        spokenTicks += 1;
        lastSpoke = now;
      }
      // One short knock or tap is not speaking
      if (spokenTicks >= 4 && now - lastSpoke >= QUIET_MS) {
        clearInterval(timer);
        void stopByItself();
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => () => job.current?.abort(), []);

  return {isOn: phase !== 'idle', phase, seconds, recording, start, stop, cancel, startSample};
}

export type VoiceNote = ReturnType<typeof useVoiceNote>;
