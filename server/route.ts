// The one address the page calls: /api/note. It runs inside the Vite server, so the key never reaches the browser.
//   GET   says if the voice service is connected
//   POST  takes a recorded clip or typed text, and gives back her words and the details in them
import type {IncomingMessage, ServerResponse} from 'node:http';
import type {Plugin} from 'vite';
import {QUESTIONS} from '../src/logic/note.ts';
import {ServiceError, understand} from './sarvam.ts';

const MAX_CLIP_BYTES = 3_000_000; // 30 seconds of speech is well below this
const MAX_TEXT_BYTES = 2000;

async function readBody(request: IncomingMessage, limit: number): Promise<Buffer<ArrayBuffer> | undefined> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of request as AsyncIterable<Buffer>) {
    size += part.length;
    if (size <= limit) parts.push(part);
  }
  return size <= limit ? Buffer.concat(parts) : undefined;
}

/** Another website must not be able to spend the team's credits through this page */
function isOwnPage({headers: {origin, host}}: IncomingMessage) {
  return origin !== undefined && URL.parse(origin)?.host === host;
}

export function noteRoute(key: string | undefined, send?: typeof fetch) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    const reply = (status: number, body: object) => {
      response.writeHead(status, {'content-type': 'application/json', 'cache-control': 'no-store'});
      response.end(JSON.stringify(body));
    };
    if (request.method === 'GET') return reply(200, {isConnected: Boolean(key)});
    if (request.method !== 'POST') return reply(405, {error: 'method'});
    if (!isOwnPage(request)) return reply(403, {error: 'origin'});
    if (!key) return reply(503, {error: 'no-key'});

    // The browser adds the codec, as in audio/webm;codecs=opus
    const type = (request.headers['content-type'] ?? '').split(';')[0].trim();
    const isText = type === 'text/plain';
    if (!isText && !/^audio\/[\w.+-]+$/.test(type)) return reply(415, {error: 'type'});

    try {
      const body = await readBody(request, isText ? MAX_TEXT_BYTES : MAX_CLIP_BYTES);
      if (!body) return reply(413, {error: 'size'});
      const asks = new URL(request.url ?? '/', 'http://localhost').searchParams.get('asked');
      const asked = QUESTIONS.find((question) => question === asks);
      const note = isText ? body.toString('utf8') : new Blob([body], {type});
      reply(200, await understand(note, {key, asked, fetch: send}));
    } catch (problem) {
      // For the person who runs the server. Her words are never in it.
      console.error(`Voice note failed. ${problem instanceof ServiceError ? problem.message : 'Unexpected error'}`);
      if (!response.headersSent) reply(502, {error: 'service'});
    }
  };
}

export function noteServer(key: string | undefined): Plugin {
  const route = noteRoute(key);
  const handle = (request: IncomingMessage, response: ServerResponse) => void route(request, response);
  return {
    name: 'bazaar-note',
    configureServer: ({middlewares}) => void middlewares.use('/api/note', handle),
    configurePreviewServer: ({middlewares}) => void middlewares.use('/api/note', handle),
  };
}
