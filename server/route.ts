// The three addresses the page calls. The key stays here and never reaches the browser.
// On this computer they run inside the Vite server (server/vite.ts), and online in api/ on Vercel or in netlify/functions/api.mts.
//   GET  /api/note   says if the AI service is connected
//   POST /api/note   takes a recorded clip or typed text, and gives back her words and the details in them
//   POST /api/quote  takes the product and the buyer, and gives back the words of a quote, without any number
//   POST /api/speak  takes a Hindi line, and gives back the sound of it
import {buyers} from '../src/data/story.ts';
import {words} from '../src/data/words.ts';
import {ASKED} from '../src/logic/amount.ts';
import {GOODS, isFoodName, KINDS, type Product} from '../src/logic/note.ts';
import {writeQuote, type QuoteRequest} from './quote.ts';
import {say, ServiceError, understand, type Options} from './sarvam.ts';

const MAX_CLIP_BYTES = 3_000_000; // 30 seconds of speech is well below this
const MAX_TEXT_BYTES = 2000;
const MAX_LINE_BYTES = 1200; // one sentence. The longest quote the page allows is 320 letters, of 3 bytes each

/** Why a request is refused */
class Refused extends Error {
  readonly status: number;
  constructor(status: number, reason: string) {
    super(reason);
    this.status = status;
  }
}

async function readBody({body}: Request, limit: number): Promise<Buffer<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of body ?? []) {
    size += part.length;
    if (size <= limit) parts.push(part);
  }
  if (size > limit) throw new Refused(413, 'size');
  return Buffer.concat(parts);
}

/** The browser adds the codec, as in audio/webm;codecs=opus */
const typeOf = ({headers}: Request) => (headers.get('content-type') ?? '').split(';')[0].trim();

/** Another website must not be able to spend the team's credits through this page */
function isOwnPage({headers, url}: Request) {
  const from = URL.parse(headers.get('origin') ?? '')?.host;
  // Vercel promises the public address only in the host header. A page can't change that header.
  return from !== undefined && [headers.get('host'), new URL(url).host].includes(from);
}

type Work = (request: Request, options: Options) => Promise<object | Buffer<ArrayBuffer>>;
export type Route = (request: Request) => Promise<Response>;

function reply(status: number, body: object | Buffer<ArrayBuffer>) {
  const isSound = Buffer.isBuffer(body);
  const headers = {'content-type': isSound ? 'audio/mpeg' : 'application/json', 'cache-control': 'no-store'};
  return new Response(isSound ? body : JSON.stringify(body), {status, headers});
}

const routeFor = (name: string, work: Work) => (key: string | undefined, send?: typeof fetch): Route => async (request) => {
  if (request.method === 'GET') return reply(200, {isConnected: Boolean(key)});
  if (request.method !== 'POST') return reply(405, {error: 'method'});
  if (!isOwnPage(request)) return reply(403, {error: 'origin'});
  if (!key) return reply(503, {error: 'no-key'});
  try {
    return reply(200, await work(request, {key, fetch: send}));
  } catch (problem) {
    if (problem instanceof Refused) return reply(problem.status, {error: problem.message});
    // For the person who runs the server. Her words are never in it.
    console.error(`${name} failed. ${problem instanceof ServiceError ? problem.message : 'Unexpected error'}`);
    return reply(502, {error: 'service'});
  }
};

export const noteRoute = routeFor('Voice note', async (request, options) => {
  const type = typeOf(request);
  const isText = type === 'text/plain';
  if (!isText && !/^audio\/[\w.+-]+$/.test(type)) throw new Refused(415, 'type');
  const body = await readBody(request, isText ? MAX_TEXT_BYTES : MAX_CLIP_BYTES);
  const asks = new URL(request.url).searchParams.get('asked');
  const asked = ASKED.find((question) => question === asks);
  return understand(isText ? body.toString('utf8') : new Blob([body], {type}), {...options, asked});
});

/** Only a name of a product and a buyer that the page knows can go to the model */
function quoteRequest(body: string): QuoteRequest {
  try {
    const {product, buyer} = JSON.parse(body) as {product: Product; buyer: string};
    const known = buyers.find(({id}) => id === buyer);
    if (known && [...KINDS, ...GOODS].includes(product.kind) && isFoodName(product)) return {product, buyer: words.buyers.name(known).en};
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
  const line = (await readBody(request, MAX_LINE_BYTES)).toString('utf8').trim();
  if (!/\p{Script=Devanagari}/u.test(line)) throw new Refused(400, 'request');
  return say(line, options);
});

export const routesFor = (key: string | undefined): Record<string, Route> => ({
  '/api/note': noteRoute(key),
  '/api/quote': quoteRoute(key),
  '/api/speak': speakRoute(key),
});
