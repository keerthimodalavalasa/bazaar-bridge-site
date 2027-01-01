// /api/note on Vercel. The key is a secret in Vercel's own settings, never in this project.
import {noteRoute} from '../server/route.ts';

export default {fetch: noteRoute(process.env.SARVAM_API_KEY)};
