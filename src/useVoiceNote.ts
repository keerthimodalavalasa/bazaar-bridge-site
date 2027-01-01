import {useEffect, useEffectEvent, useRef, useState} from 'react';
import {hearsOffline, startHearing, type Hearing} from './services/hear';
import {startRecording, type Recording} from './services/record';
import type {Asked} from './logic/amount';
import type {Heard} from './logic/note';
import {isConnected, understand} from './services/voice';

// The speech service takes clips of up to 30 seconds
const MAX_SECONDS = 28;
// She may pause to think, so it waits this long after she goes quiet
const QUIET_MS = 5000;
const TICK_MS = 100;

type Phase = 'idle' | 'asking' | 'recording' | 'working' | 'stuck';
type Problem = 'microphone' | 'service';

type Options = {
  /** The question she answers with this note */
  asked?: Asked;
  onNote: (note: Heard) => void;
  /** The button she said, or null if nothing listened for words */
  onWords: (said: string | null, isOffline: boolean) => void;
};

/**
 * The microphone. A note goes to our server, which finds the details in it. With followsWords she says a button,
 * and the browser turns that into words.
 */
export function useVoiceNote({asked, onNote, onWords}: Options) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [isNote, setIsNote] = useState(true);
  const hearing = useRef<Hearing | undefined>(undefined);
  const job = useRef<AbortController | null>(null);
  const isTiming = phase === 'recording';

  const getStuck = (reason: Problem) => {
    setRecording(null);
    setProblem(reason);
    setPhase('stuck');
  };

  /** With followsWords it also turns her speech into words */
  const start = async ({followsWords = false} = {}) => {
    job.current?.abort();
    const {signal} = (job.current = new AbortController());
    hearing.current = undefined;
    setSaid(null);
    setSeconds(0);
    setProblem(undefined);
    setIsNote(!followsWords);
    setPhase('asking');
    try {
      if (!followsWords && !(await isConnected())) return signal.aborted ? undefined : getStuck('service');
      if (signal.aborted) return;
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
      if (!signal.aborted) getStuck('microphone');
    }
  };

  const cancel = () => {
    job.current?.abort();
    setRecording(null);
    setPhase('idle');
  };

  /** Her note, recorded or typed, goes to the server */
  const sendNote = async (note: Blob | string, signal: AbortSignal) => {
    setPhase('working');
    try {
      const heard = await understand(note, asked, signal);
      if (signal.aborted) return;
      setPhase('idle');
      onNote(heard);
    } catch {
      if (!signal.aborted) getStuck('service');
    }
  };

  const sendText = (text: string) => {
    job.current?.abort();
    job.current = new AbortController();
    setProblem(undefined);
    setSaid(null);
    setIsNote(true);
    return sendNote(text, job.current.signal);
  };

  const stop = async () => {
    if (!isTiming || !recording) return;
    // Stop keeps the clip. Cancel, or leaving the page, drops it.
    const clip = recording.finish();
    const lastWords = hearing.current?.finish();
    hearing.current = undefined;
    job.current?.abort();
    const {signal} = (job.current = new AbortController());
    setRecording(null);
    setPhase('working');
    if (isNote) {
      const note = await clip;
      if (!signal.aborted) await sendNote(note, signal);
      return;
    }
    const words = lastWords ? await lastWords : null;
    if (signal.aborted) return;
    setPhase('idle');
    onWords(words, isOffline);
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

  return {isOn: phase !== 'idle', phase, problem, isNote, seconds, recording, said, isOffline, start, stop, cancel, sendText};
}

export type VoiceNote = ReturnType<typeof useVoiceNote>;
