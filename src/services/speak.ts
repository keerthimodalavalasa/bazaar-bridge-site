// A stand-in for the real voice: the browser reads the Hindi words aloud.
// The Hindi voice in Chrome comes from the internet, and its first line can take several seconds to start.
// If it fails or stays silent it gets one more try. Without a Hindi voice the words are still on the screen.
import type {Line} from '../data/words';

const START_LIMIT_MS = 15_000;
let waiting = 0;
let current = 0;

export function stop() {
  current += 1;
  clearTimeout(waiting);
  window.speechSynthesis?.cancel();
}

/** A voice on the device comes first, because it needs no internet */
function findHindiVoice() {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.toLowerCase().startsWith('hi'));
  return voices.find((voice) => voice.localService) ?? voices[0];
}

export function speak(line: Line, triesLeft = 1) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  stop();
  const mine = current;
  const tryAgain = () => {
    if (mine === current && triesLeft > 0) speak(line, triesLeft - 1);
  };

  const voice = findHindiVoice();
  // Online voices can join the list a little later
  if (!voice && synth.getVoices().length > 0) {
    const lookAgain = () => {
      if (mine === current) speak(line, triesLeft);
    };
    synth.addEventListener('voiceschanged', lookAgain, {once: true});
    return;
  }
  const words = new SpeechSynthesisUtterance(line.hi);
  words.lang = 'hi-IN';
  words.voice = voice ?? null;
  words.addEventListener('start', () => {
    if (mine === current) clearTimeout(waiting);
  });
  words.addEventListener('error', tryAgain);
  waiting = window.setTimeout(tryAgain, START_LIMIT_MS);
  synth.speak(words);
}
