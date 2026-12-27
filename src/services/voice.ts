// Turns her voice note into a product, a quantity and a price.
// For now it always gives the sample in story.ts. Later a server route replaces this,
// because the speech service needs a key and a key must never be in the browser.
import {story} from '../data/story';

export type VoiceResult =
  | {status: 'heard'; product: string; kgPerWeek: number; pricePerKg: number}
  | {status: 'unclear'; question: string};

export async function listen(signal: AbortSignal): Promise<VoiceResult> {
  signal.throwIfAborted();
  const {product, kgPerWeek, pricePerKg} = story.seller;
  return {status: 'heard', product, kgPerWeek, pricePerKg};
}
