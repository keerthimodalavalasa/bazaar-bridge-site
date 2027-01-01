// The backup for Sarvam AI's voice: the browser reads the Hindi words aloud.
// The Hindi voice in Chrome comes from the internet, and its first line can take several seconds to start.
// If it fails or stays silent it gets one more try. Without a Hindi voice the words are still on the screen.

const START_LIMIT_MS = 15_000;

/** What a part of the page that follows the voice can hear about it */
export type VoiceEvents = {
  /** With the length of the sound in seconds, if it is known */
  onStart?: (seconds?: number) => void;
  onEnd?: () => void;
  /** Nothing can read the line aloud */
  onSilent?: () => void;
};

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

export function speak(text: string, events: VoiceEvents = {}, triesLeft = 1) {
  const synth = window.speechSynthesis;
  if (!synth) return events.onSilent?.();
  stop();
  const mine = current;
  const tryAgain = () => {
    if (mine !== current) return;
    if (triesLeft > 0) speak(text, events, triesLeft - 1);
    else events.onSilent?.();
  };

  const voice = findHindiVoice();
  // Online voices can join the list a little later
  if (!voice && synth.getVoices().length > 0) {
    const lookAgain = () => {
      if (mine === current) speak(text, events, triesLeft);
    };
    synth.addEventListener('voiceschanged', lookAgain, {once: true});
    return events.onSilent?.();
  }
  const words = new SpeechSynthesisUtterance(text);
  words.lang = 'hi-IN';
  words.voice = voice ?? null;
  words.addEventListener('start', () => {
    if (mine !== current) return;
    clearTimeout(waiting);
    events.onStart?.();
  });
  words.addEventListener('end', () => {
    if (mine === current) events.onEnd?.();
  });
  words.addEventListener('error', tryAgain);
  waiting = window.setTimeout(tryAgain, START_LIMIT_MS);
  synth.speak(words);
}
