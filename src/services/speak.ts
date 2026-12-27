// A stand-in for the real voice: the browser reads the words aloud.
// The Hindi voice in Chrome comes from the internet. If it is missing, fails or doesn't start in time,
// the device's own English voice reads the English line. Without any voice the words are still on the screen.
import type {Line} from '../data/words';

const START_LIMIT_MS = 4000;
let waiting = 0;

export function stop() {
  clearTimeout(waiting);
  window.speechSynthesis?.cancel();
}

/** A voice on the device comes first, because it needs no internet */
function findVoice(start: string) {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.replace('_', '-').toLowerCase().startsWith(start));
  return voices.find((voice) => voice.localService) ?? voices[0];
}

function speakEnglish(text: string) {
  stop();
  const words = new SpeechSynthesisUtterance(text);
  words.lang = 'en-IN';
  words.voice = findVoice('en-in') ?? findVoice('en') ?? null;
  window.speechSynthesis.speak(words);
}

export function speak(line: Line) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  stop();
  const voice = findVoice('hi');
  // The list can be empty at first. Then the browser picks a voice from the language.
  if (!voice && synth.getVoices().length > 0) {
    speakEnglish(line.en);
    return;
  }
  const words = new SpeechSynthesisUtterance(line.hi);
  words.lang = 'hi-IN';
  words.voice = voice ?? null;
  const thisWait = window.setTimeout(() => speakEnglish(line.en), START_LIMIT_MS);
  waiting = thisWait;
  words.addEventListener('start', () => clearTimeout(thisWait));
  words.addEventListener('error', ({error}) => {
    // Stopped on purpose is not a problem
    if (error !== 'canceled' && error !== 'interrupted') speakEnglish(line.en);
  });
  synth.speak(words);
}
