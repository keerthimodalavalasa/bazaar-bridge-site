// Runs the three addresses inside the Vite server, for npm run dev and npm run preview
import type {IncomingMessage, ServerResponse} from 'node:http';
import {Readable} from 'node:stream';
import type {Plugin} from 'vite';
import {routesFor, type Route} from './route.ts';

/** Vite speaks Node's own request and response. The routes speak the web's, as Netlify does. */
export const forNode = (route: Route) => async (request: IncomingMessage, response: ServerResponse) => {
  const {method, url = '/', headers} = request;
  // Joined as text: as a relative address, //other.site would change the host that isOwnPage checks
  const address = `http://${headers.host}${url}`;
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const answer = await route(new Request(address, {
    method,
    headers: {'content-type': headers['content-type'] ?? '', ...(headers.origin && {origin: headers.origin})},
    ...(hasBody && {body: Readable.toWeb(request) as ReadableStream, duplex: 'half'}),
  }));
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  response.end(Buffer.from(await answer.arrayBuffer()));
};

export function aiServer(key: string | undefined): Plugin {
  const routes = Object.entries(routesFor(key)).map(([path, route]) => [path, forNode(route)] as const);
  const add = (middlewares: {use: (path: string, handle: (request: IncomingMessage, response: ServerResponse, next: (problem: unknown) => void) => void) => unknown}) => {
    for (const [path, handle] of routes) middlewares.use(path, (request, response, next) => void handle(request, response).catch(next));
  };
  return {
    name: 'bazaar-ai',
    configureServer: ({middlewares}) => add(middlewares),
    configurePreviewServer: ({middlewares}) => add(middlewares),
  };
}
