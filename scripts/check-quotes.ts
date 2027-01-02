// Asks Sarvam AI for a quote for every buyer and everything that they buy, and prints the texts to read.
// It counts how many pass our checks. It uses the key and costs a little. Run it with: npm run check:quotes
import {writeQuote} from '../server/quote.ts';
import {makers} from '../src/data/makers.ts';
import {buyers} from '../src/data/story.ts';
import {words} from '../src/data/words.ts';
import type {Kind, Product} from '../src/logic/note.ts';

const products: Partial<Record<Kind, [en: string, hi: string]>> = {
  mango_pickle: ['Mango pickle', 'आम का अचार'],
  lemon_pickle: ['Lemon pickle', 'नींबू का अचार'],
  other_pickle: ['Garlic pickle', 'लहसुन का अचार'],
  papad: ['Moong papad', 'मूंग पापड़'],
  sweets: ['Besan laddu', 'बेसन के लड्डू'],
  snacks: ['Chakli', 'चकली'],
  spices: ['Turmeric powder', 'हल्दी पाउडर'],
  ghee: ['Cow ghee', 'गाय का घी'],
  bakery: ['Ragi biscuits', 'रागी के बिस्कुट'],
};
for (const {note: {details: {product}}} of makers) products[product!.kind] = [product!.en, product!.hi];

const key = process.env.SARVAM_API_KEY;
if (!key) throw new Error('Put SARVAM_API_KEY in .env first');

const jobs = buyers.flatMap((buyer) =>
  Object.entries(products)
    .filter(([kind]) => buyer.paysUpTo[kind as Kind] !== undefined)
    .map(([kind, [en, hi]]) => ({product: {en, hi, kind: kind as Kind} satisfies Product, buyer: words.buyers.name(buyer).en})),
);
let used = 0;
const waiting = jobs.values();
// Four at a time, to stay below the limit for each minute
await Promise.all(
  Array.from({length: 4}, async () => {
    for (const job of waiting) {
      const text = await writeQuote(job, {key}).catch((problem: unknown) => console.log(`FAIL  ${String(problem)}`));
      if (text) used += 1;
      console.log(`${job.product.en}, ${job.buyer}\n  ${text ? `${text.en}\n  ${text.hi}` : 'Not allowed. The page uses its fixed words.'}`);
    }
  }),
);
console.log(`${used} of ${jobs.length} texts can be used`);
