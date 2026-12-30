// Turns her speech into words with the browser's own speech recognition, so no key is needed.
// If Hindi is already downloaded in Chrome, it works on the device, without internet. Otherwise the browser
// does it on its maker's servers: her voice goes there while the microphone is on.
// A server route with the team's speech service can replace this later.

export type Hearing = {
  /** Ends, and gives all the words. They are empty if nothing was understood. */
  finish: () => Promise<string>;
  cancel: () => void;
  /** For example, there is no internet */
  hasFailed: () => boolean;
};

// TypeScript doesn't know this browser feature yet
type Recognizer = EventTarget & {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  start: (track?: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
};
type RecognizerClass = {
  new (): Recognizer;
  available?: (options: typeof HINDI) => Promise<string>;
  install?: (options: typeof HINDI) => Promise<boolean>;
};
type RecognizerWindow = {SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass};

const HINDI = {langs: ['hi-IN'], processLocally: true};

function findRecognizer() {
  const {SpeechRecognition, webkitSpeechRecognition} = window as unknown as RecognizerWindow;
  return SpeechRecognition ?? webkitSpeechRecognition;
}

/** Can this device turn Hindi into words without internet? */
export async function hearsOffline(): Promise<boolean> {
  const Recognition = findRecognizer();
  try {
    const status = await Recognition?.available?.(HINDI);
    // The download is big, so only the team's own computer starts it, never a visitor's phone
    if (import.meta.env.DEV && status === 'downloadable') void Recognition?.install?.(HINDI).catch(() => {});
    return status === 'available';
  } catch {
    return false;
  }
}

// On slow internet the words arrive after she stops. If some are here already, only the last ones can be missing.
const FIRST_WORDS_MS = 10_000;
const LAST_WORDS_MS = 1500;

/** Gives nothing if this browser can't do it */
export function startHearing(
  track: MediaStreamTrack,
  isOffline: boolean,
  onWords: (words: string) => void,
): Hearing | undefined {
  const Recognition = findRecognizer();
  if (!Recognition) return;

  const recognizer = new Recognition();
  recognizer.lang = 'hi-IN';
  recognizer.continuous = true;
  recognizer.interimResults = true;
  if (isOffline) recognizer.processLocally = true;

  let earlier = ''; // words from before the browser took a break
  let current = '';
  let isOver = false;
  let hasFailed = false;
  let hasEnded = false;
  let onOver = () => {};
  const words = () => `${earlier} ${current}`.trim();

  recognizer.addEventListener('result', (event) => {
    current = Array.from((event as SpeechRecognitionEvent).results, (result) => result[0].transcript).join(' ');
    onWords(words());
  });
  recognizer.addEventListener('error', (event) => {
    // Silence is not a problem: it listens again
    if ((event as SpeechRecognitionErrorEvent).error !== 'no-speech') hasFailed = true;
  });
  recognizer.addEventListener('end', () => {
    earlier = words();
    current = '';
    if (isOver || hasFailed || track.readyState === 'ended') {
      hasEnded = true;
      onOver();
    } else recognizer.start(track);
  });
  recognizer.start(track);

  return {
    finish: () =>
      new Promise((resolve) => {
        isOver = true;
        onOver = () => resolve(words());
        if (hasEnded) return onOver();
        setTimeout(onOver, words() ? LAST_WORDS_MS : FIRST_WORDS_MS);
        recognizer.stop();
      }),
    cancel: () => {
      if (isOver) return;
      isOver = true;
      recognizer.abort();
    },
    hasFailed: () => hasFailed,
  };
}
