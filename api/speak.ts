// /api/speak on Vercel. The key is a secret in Vercel's own settings, never in this project.
import {speakRoute} from '../server/route.ts';

export default {fetch: speakRoute(process.env.SARVAM_API_KEY)};
