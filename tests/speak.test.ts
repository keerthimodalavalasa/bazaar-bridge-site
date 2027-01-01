// Reading a line aloud, with a stand-in for the browser's sound player, its own voice and our server.
import assert from 'node:assert/strict';
import {beforeEach, test} from 'node:test';

let heard: string[] = []; // what comes out of the speaker, in order
let asked: string[] = []; // the lines our server was asked for
let answer: () => Promise<Response>;
let canPlay = true;
let isLong = false; // a sentence that is still being heard

class Player {
  src = '';
  onended?: () => void;
  pause() {}
  async play() {
    if (!canPlay) throw new DOMException('no tap yet', 'NotAllowedError');
    heard.push(this.src.startsWith('blob:') ? 'sarvam' : 'silence');
    if (!isLong) queueMicrotask(() => this.onended?.());
  }
}
const voices = [{lang: 'hi-IN', localService: true}];
const taps: (() => void)[] = [];
Object.assign(globalThis, {
  Audio: Player,
  document: {addEventListener: (_: string, tap: () => void) => taps.push(tap)},
  window: {
    setTimeout: () => 0,
    speechSynthesis: {cancel() {}, getVoices: () => voices, speak: ({text}: {text: string}) => heard.push(`browser: ${text}`)},
  },
  SpeechSynthesisUtterance: class {
    text: string;
    constructor(text: string) {
      this.text = text;
    }
    addEventListener() {}
  },
  fetch: (_: string, {body}: {body: string}) => {
    asked.push(body);
    return answer();
  },
});

// The page's own code is for a browser, so its types are not part of this check
const file = String(new URL('../src/services/speak.ts', import.meta.url));
const {speak, stop} = (await import(file)) as {speak: (line: {hi: string; en: string}) => Promise<void>; stop: () => void};
const line = (hi: string) => ({hi, en: ''});
const sound = async () => new Response(new Blob(['sound']));

beforeEach(() => {
  heard = [];
  asked = [];
  answer = sound;
  canPlay = true;
  isLong = false;
});

test('the voice from our server reads the line, and the same line is fetched only once', async () => {
  await speak(line('एक'));
  await speak(line('एक'));
  assert.deepEqual(heard, ['sarvam', 'sarvam']);
  assert.deepEqual(asked, ['एक']);
});

test('a line is read sentence by sentence, and a question that comes back costs nothing', async () => {
  await speak(line('एक किलो ₹180 का। ठीक है?'));
  await speak(line('एक किलो ₹2,800 का। ठीक है?'));
  assert.deepEqual(asked, ['एक किलो ₹180 का।', 'ठीक है?', 'एक किलो ₹2,800 का।']);
  assert.equal(heard.length, 4);
});

test('if a later sentence fails, the browser reads the rest', async () => {
  const answers = [sound, async () => new Response('{}', {status: 502}), sound];
  answer = () => answers.shift()!();
  await speak(line('आठ। नौ। दस।'));
  assert.deepEqual(heard, ['sarvam', 'browser: नौ। दस।']);
});

test('when she goes on in the middle of a line, the next sentence is not heard', async () => {
  isLong = true;
  void speak(line('ग्यारह। बारह।'));
  await new Promise((resolve) => setTimeout(resolve, 20));
  stop();
  isLong = false;
  await speak(line('तेरह।'));
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(heard, ['sarvam', 'sarvam']);
});

test('without the service the browser reads the line, and the next time the service is asked again', async () => {
  answer = async () => new Response('{}', {status: 503});
  await speak(line('दो'));
  answer = async () => { throw new TypeError('offline'); };
  await speak(line('दो'));
  answer = sound;
  await speak(line('दो'));
  assert.deepEqual(heard, ['browser: दो', 'browser: दो', 'sarvam']);
  assert.equal(asked.length, 3);
});

test('a line that arrives after she went on is never heard, by either voice', async () => {
  let arrive = () => {};
  const late = () => new Promise<void>((resolve) => (arrive = resolve));
  answer = () => late().then(sound);
  const first = speak(line('तीन'));
  stop();
  arrive();
  await first;
  answer = () => late().then(() => Promise.reject(new TypeError('offline')));
  const second = speak(line('चार'));
  stop();
  arrive();
  await second;
  assert.deepEqual(heard, []);
});

test('a new line replaces the one that is still on its way', async () => {
  const arrive: (() => void)[] = [];
  answer = () => new Promise<void>((resolve) => arrive.push(resolve)).then(sound);
  const lines = [speak(line('पाँच')), speak(line('छह'))];
  arrive[1]();
  await lines[1];
  arrive[0]();
  await lines[0];
  assert.deepEqual(heard, ['sarvam']);
});

test('a player that may not play yet leaves the line to the browser, and the first tap unlocks it', async () => {
  canPlay = false;
  await speak(line('सात'));
  assert.deepEqual(heard, ['browser: सात']);
  canPlay = true;
  assert.equal(taps.length, 1);
  taps[0]();
  assert.equal(heard.at(-1), 'silence');
});
