import {useEffect, useEffectEvent, useRef, useState} from 'react';
import {hearsOffline, startHearing, type Hearing} from './services/hear';
import {startRecording, type Recording} from './services/record';
import {listen, type VoiceResult} from './services/voice';

// The speech service takes clips of up to 30 seconds
const MAX_SECONDS = 30;
// She may pause to think, so it waits this long after she goes quiet
const QUIET_MS = 5000;
const TICK_MS = 100;

type Phase = 'idle' | 'asking' | 'recording' | 'sample' | 'refused' | 'working';

/**
 * One voice note: ask for the microphone, record, stop, and wait for the result.
 * The result comes with her words, or with null if nothing listened for words.
 */
export function useVoiceNote(onResult: (result: VoiceResult, said: string | null, isOffline: boolean) => void) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const hearing = useRef<Hearing | undefined>(undefined);
  const job = useRef<AbortController | null>(null);
  const isTiming = phase === 'recording' || phase === 'sample';

  /** With followsWords it also turns her speech into words */
  const start = async ({followsWords = false} = {}) => {
    job.current?.abort();
    const {signal} = (job.current = new AbortController());
    hearing.current = undefined;
    setSaid(null);
    setSeconds(0);
    setPhase('asking');
    try {
      const [started, offline] = await Promise.all([startRecording(), followsWords && hearsOffline()]);
      // Cancel, or leaving the page, always turns the microphone off
      signal.addEventListener('abort', started.stop, {once: true});
      if (signal.aborted) return started.stop();
      if (followsWords) {
        const heard = startHearing(started.track, offline, setSaid);
        hearing.current = heard;
        if (heard) {
          setSaid('');
          setIsOffline(offline);
          signal.addEventListener('abort', heard.cancel, {once: true});
        }
      }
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
    const lastWords = hearing.current?.finish();
    hearing.current = undefined;
    job.current?.abort();
    const {signal} = (job.current = new AbortController());
    setRecording(null);
    setPhase('working');
    const [result, words] = await Promise.all([listen(signal), lastWords ?? null]);
    if (signal.aborted) return;
    setPhase('idle');
    onResult(result, words, isOffline);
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
      const isDone = spokenTicks >= 4 && now - lastSpoke >= QUIET_MS;
      if (isDone || hearing.current?.hasFailed()) {
        clearInterval(timer);
        void stopByItself();
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => () => job.current?.abort(), []);

  return {isOn: phase !== 'idle', phase, seconds, recording, said, isOffline, start, stop, cancel, startSample};
}

export type VoiceNote = ReturnType<typeof useVoiceNote>;
