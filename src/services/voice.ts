// Sends her note to our own server route, which asks Sarvam AI what she said. The key is only on the server.
// If that fails the page says so and offers the sample. It never uses the sample by itself.
import {sampleDetails} from '../data/story';
import {words} from '../data/words';
import {shortHeard, type Asked} from '../logic/amount';
import type {Heard} from '../logic/note';

const ROUTE = '/api/note';

/** Is there a server with a key? A page without one can only show the sample. */
export async function isConnected(): Promise<boolean> {
  try {
    const answer = await fetch(ROUTE, {signal: AbortSignal.timeout(5000)});
    return ((await answer.json()) as {isConnected?: boolean}).isConnected === true;
  } catch {
    return false;
  }
}

/** A recorded clip or typed text. With asked, it is the answer to that question. */
export async function understand(note: Blob | string, asked: Asked | undefined, signal: AbortSignal): Promise<Heard> {
  // A typed number needs no service
  const short = typeof note === 'string' ? shortHeard(note, asked) : undefined;
  if (short) return short;
  const answer = await fetch(asked ? `${ROUTE}?asked=${asked}` : ROUTE, {
    method: 'POST',
    headers: {'content-type': typeof note === 'string' ? 'text/plain' : note.type || 'audio/webm'},
    body: note,
    signal,
  });
  if (!answer.ok) throw new Error(`The voice service answered ${answer.status}`);
  return (await answer.json()) as Heard;
}

export const sampleNote: Heard = {isSample: true, said: words.landing.voiceNote.hi, details: sampleDetails};
