// The same three addresses, online. The key is a secret in Netlify's own settings, never in this project.
import {routesFor} from '../../server/route.ts';

const routes = routesFor(process.env.SARVAM_API_KEY);

export default (request: Request) => routes[new URL(request.url).pathname]?.(request) ?? new Response(null, {status: 404});

// Netlify reads this without running it, so it has to be plain values
export const config = {
  path: ['/api/note', '/api/quote', '/api/speak'],
  // For each visitor. A whole story needs about 40 requests over a few minutes.
  rateLimit: {windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain']},
};
