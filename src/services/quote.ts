// Asks our server for the words of the quote. If that fails, or takes too long, the quote has our fixed words.
import type {BuyerId} from '../data/story';
import {words} from '../data/words';
import type {Product} from '../logic/note';
import type {QuoteText} from '../logic/quote';

const LIMIT_MS = 8000;

/** The words hold no number, so they still fit when she changes her price. They are gone when the page closes. */
const written = new Map<string, QuoteText>();

export async function writeQuote({hi, en, kind}: Product, buyer: BuyerId, signal: AbortSignal): Promise<QuoteText> {
  const product = {hi, en, kind};
  const name = `${en}, ${buyer}`;
  const known = written.get(name);
  if (known) return known;
  try {
    const answer = await fetch('/api/quote', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({product, buyer}),
      signal: AbortSignal.any([signal, AbortSignal.timeout(LIMIT_MS)]),
    });
    const {text} = (await answer.json()) as {text?: QuoteText | null};
    if (!answer.ok || !text) return words.quote.standard(product);
    written.set(name, text);
    return text;
  } catch {
    return words.quote.standard(product);
  }
}
