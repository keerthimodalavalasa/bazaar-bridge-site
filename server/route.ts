// The three addresses the page calls. They run inside the Vite server, so the key never reaches the browser.
//   GET  /api/note   says if the AI service is connected
//   POST /api/note   takes a recorded clip or typed text, and gives back her words and the details in them
//   POST /api/quote  takes the food and the buyer, and gives back the words of a quote, without any number
//   POST /api/speak  takes a Hindi line, and gives back the sound of it
import type {IncomingMessage, ServerResponse} from 'node:http';
import type {Plugin} from 'vite';
import {buyers} from '../src/data/story.ts';
import {words} from '../src/data/words.ts';
import {ASKED} from '../src/logic/amount.ts';
import {isFoodName, KINDS, type Product} from '../src/logic/note.ts';
import {writeQuote, type QuoteRequest} from './quote.ts';
import {say, ServiceError, understand, type Options} from './sarvam.ts';

const MAX_CLIP_BYTES = 3_000_000; // 30 seconds of speech is well below this
const MAX_TEXT_BYTES = 2000;

/** Why a request is refused */
class Refused extends Error {
  readonly status: number;
  constructor(status: number, reason: string) {
    super(reason);
    this.status = status;
  }
}

async function readBody(request: IncomingMessage, limit: number): Promise<Buffer<ArrayBuffer>> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of request as AsyncIterable<Buffer>) {
    size += part.length;
    if (size <= limit) parts.push(part);
  }
  if (size > limit) throw new Refused(413, 'size');
  return Buffer.concat(parts);
}

/** The browser adds the codec, as in audio/webm;codecs=opus */
const typeOf = ({headers}: IncomingMessage) => (headers['content-type'] ?? '').split(';')[0].trim();

/** Another website must not be able to spend the team's credits through this page */
function isOwnPage({headers: {origin, host}}: IncomingMessage) {
  return origin !== undefined && URL.parse(origin)?.host === host;
}

type Work = (request: IncomingMessage, options: Options) => Promise<object | Buffer>;

function routeFor(name: string, work: Work) {
  return (key: string | undefined, send?: typeof fetch) => async (request: IncomingMessage, response: ServerResponse) => {
    const reply = (status: number, body: object | Buffer) => {
      const isSound = Buffer.isBuffer(body);
      response.writeHead(status, {'content-type': isSound ? 'audio/mpeg' : 'application/json', 'cache-control': 'no-store'});
      response.end(isSound ? body : JSON.stringify(body));
    };
    if (request.method === 'GET') return reply(200, {isConnected: Boolean(key)});
    if (request.method !== 'POST') return reply(405, {error: 'method'});
    if (!isOwnPage(request)) return reply(403, {error: 'origin'});
    if (!key) return reply(503, {error: 'no-key'});
    try {
      reply(200, await work(request, {key, fetch: send}));
    } catch (problem) {
      if (problem instanceof Refused) return reply(problem.status, {error: problem.message});
      // For the person who runs the server. Her words are never in it.
      console.error(`${name} failed. ${problem instanceof ServiceError ? problem.message : 'Unexpected error'}`);
      if (!response.headersSent) reply(502, {error: 'service'});
    }
  };
}

export const noteRoute = routeFor('Voice note', async (request, options) => {
  const type = typeOf(request);
  const isText = type === 'text/plain';
  if (!isText && !/^audio\/[\w.+-]+$/.test(type)) throw new Refused(415, 'type');
  const body = await readBody(request, isText ? MAX_TEXT_BYTES : MAX_CLIP_BYTES);
  const asks = new URL(request.url ?? '/', 'http://localhost').searchParams.get('asked');
  const asked = ASKED.find((question) => question === asks);
  return understand(isText ? body.toString('utf8') : new Blob([body], {type}), {...options, asked});
});

/** Only a name of a food and a buyer that the page knows can go to the model */
function quoteRequest(body: string): QuoteRequest {
  try {
    const {product, buyer} = JSON.parse(body) as {product: Product; buyer: string};
    const known = buyers.find(({id}) => id === buyer);
    if (known && KINDS.includes(product.kind) && isFoodName(product)) return {product, buyer: words.buyers.name(known).en};
  } catch {
    // Not JSON, or not the right parts
  }
  throw new Refused(400, 'request');
}

export const quoteRoute = routeFor('Quote', async (request, options) => {
  if (typeOf(request) !== 'application/json') throw new Refused(415, 'type');
  const wanted = quoteRequest((await readBody(request, MAX_TEXT_BYTES)).toString('utf8'));
  return {text: (await writeQuote(wanted, options)) ?? null};
});

export const speakRoute = routeFor('Voice', async (request, options) => {
  if (typeOf(request) !== 'text/plain') throw new Refused(415, 'type');
  const line = (await readBody(request, MAX_TEXT_BYTES)).toString('utf8').trim();
  if (!/\p{Script=Devanagari}/u.test(line)) throw new Refused(400, 'request');
  return say(line, options);
});

export function aiServer(key: string | undefined): Plugin {
  const routes = [['/api/note', noteRoute(key)], ['/api/quote', quoteRoute(key)], ['/api/speak', speakRoute(key)]] as const;
  const add = (middlewares: {use: (path: string, handle: (request: IncomingMessage, response: ServerResponse) => void) => unknown}) => {
    for (const [path, route] of routes) middlewares.use(path, (request, response) => void route(request, response));
  };
  return {
    name: 'bazaar-ai',
    configureServer: ({middlewares}) => add(middlewares),
    configurePreviewServer: ({middlewares}) => add(middlewares),
  };
}
