// /api/quote on Vercel. The key is a secret in Vercel's own settings, never in this project.
import {quoteRoute} from '../server/route.ts';

export default {fetch: quoteRoute(process.env.SARVAM_API_KEY)};
