// Reads a Hindi line aloud with Sarvam AI's voice, through our own server. Without a key or internet, or when it takes
// too long, the browser's own voice reads the line instead.
import type {Line} from '../data/words.ts';
import {sentencesOf} from '../logic/sentences.ts';
import * as browserVoice from './browserVoice.ts';
import type {VoiceEvents} from './browserVoice.ts';

const LIMIT_MS = 8000;

const player = new Audio();
let current = 0;

/** Each sentence is fetched once, so "Play again" starts at once. The sounds are gone when the page closes. */
const sounds = new Map<string, Promise<string>>();

// A phone may allow sound only from a player that has played during a tap. The first tap plays a moment of silence.
const SILENCE = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA';
const unlock = () => {
  player.src = SILENCE;
  player.play().catch(() => {});
};
document.addEventListener('click', unlock, {once: true, capture: true});

async function fetchSound(text: string): Promise<string> {
  const answer = await fetch('/api/speak', {
    method: 'POST',
    headers: {'content-type': 'text/plain'},
    body: text,
    signal: AbortSignal.timeout(LIMIT_MS),
  });
  if (!answer.ok) throw new Error(`The voice answered ${answer.status}`);
  return URL.createObjectURL(await answer.blob());
}

function soundOf(text: string): Promise<string> {
  const known = sounds.get(text);
  if (known) return known;
  const sound = fetchSound(text);
  sounds.set(text, sound);
  sound.catch(() => sounds.delete(text));
  return sound;
}

export function stop() {
  current += 1;
  player.pause();
  browserVoice.stop();
}

export async function speak(line: Line, events: VoiceEvents = {}): Promise<void> {
  stop();
  const mine = current;
  const sentences = sentencesOf(line.hi);
  sentences.forEach(soundOf); // the next ones load while the first is heard
  for (const [i, sentence] of sentences.entries()) {
    try {
      // Only a whole sound is played, so a bad connection can't cut a price in half
      const sound = await soundOf(sentence);
      // She went on, or the microphone is on now. A late sentence must not be heard.
      if (mine !== current) return;
      player.src = sound;
      const end = new Promise((resolve) => (player.onended = resolve));
      await player.play();
      if (i === 0) events.onStart?.(sentences.length === 1 ? player.duration : undefined);
      await end;
    } catch {
      if (mine === current) browserVoice.speak(sentences.slice(i).join(' '), events);
      return;
    }
  }
  if (mine === current) events.onEnd?.();
}
