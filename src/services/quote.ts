// Asks our server for the words of the quote. If that fails, or takes too long, the quote has our fixed words.
import type {BuyerId} from '../data/story';
import {words} from '../data/words';
import type {Product} from '../logic/note';
import type {QuoteText} from '../logic/quote';

const LIMIT_MS = 8000;

export async function writeQuote(product: Product, buyer: BuyerId, signal: AbortSignal): Promise<QuoteText> {
  try {
    const answer = await fetch('/api/quote', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({product, buyer}),
      signal: AbortSignal.any([signal, AbortSignal.timeout(LIMIT_MS)]),
    });
    const {text} = (await answer.json()) as {text?: QuoteText | null};
    return answer.ok && text ? text : words.quote.standard(product);
  } catch {
    return words.quote.standard(product);
  }
}
