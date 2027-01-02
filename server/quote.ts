// The model writes the words of the quote, in English for the buyer and in Hindi for her.
// It never gets her price or her kilos. Code checks every text before it is used.
import type {Product} from '../src/logic/note.ts';
import {neat, problemWith, type QuoteText} from '../src/logic/quote.ts';
import {askModel, type Message, type Options} from './sarvam.ts';

export type QuoteRequest = {product: Product; /** In English, like "College canteen" */ buyer: string};
type Written = {en: string; hi: string};

const SYSTEM = `You write one short, warm and polite message from a woman in India who makes or grows something at home to a buyer. You get the product and the kind of buyer. Write the same message twice: en in simple English for the buyer, and hi in simple Hindi, so that she hears exactly what the buyer will read.

Three short sentences:
1. She makes this product at home, and she can give {quantity} at {price}. Say "grow" and "उगाती हूँ" for a plant or mushrooms.
2. One friendly idea for how this kind of buyer could serve, use or sell this product.
3. A polite question: does this suit them?

Rules:
- Write {quantity} and {price} exactly like that, each one time in en and one time in hi. Code puts in words like "… kg a week" or "… cups a week", and "₹… per kg" or "₹… per 100". You don't know the numbers, so never write a number, a weight, a day or a week yourself, not even as a word like "daily" or "half".
- Copy the name of the product exactly as it is given, the English name in en and the Hindi name in hi.
- The only fact you know is that she makes it at home. Say nothing else about it: not fresh, pure, natural, healthy, clean, traditional, certified, cheap or best.
- Promise nothing: no delivery, sending, dates, samples, discounts or payment terms.
- In hi she speaks about herself as a woman ("बनाती हूँ", "दे सकती हूँ") and calls the buyer "आप". Use only Devanagari letters. In en use only English letters.`;

const example = ({product, buyer}: {product: Pick<Product, 'en' | 'hi'>; buyer: string}, written: Written): Message[] => [
  {role: 'user', content: ask(product, buyer)},
  {role: 'assistant', content: JSON.stringify(written)},
];
function ask({en, hi}: Pick<Product, 'en' | 'hi'>, buyer: string) {
  return `Product: ${en} (${hi})\nBuyer: ${buyer}`;
}
// These buyers are not in the page, so the model can't just copy them
const EXAMPLES = [
  ...example({product: {en: 'Green chilli pickle', hi: 'हरी मिर्च का अचार'}, buyer: 'Roadside dhaba'}, {
    en: 'Hello, I make green chilli pickle at home and can give you {quantity} at {price}. A spoonful next to dal and roti could please your guests. Would this suit you?',
    hi: 'नमस्ते, मैं घर पर हरी मिर्च का अचार बनाती हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। दाल-रोटी के साथ इसका एक चम्मच आपके ग्राहकों को अच्छा लगेगा। क्या यह आपके लिए ठीक रहेगा?',
  }),
  ...example({product: {en: 'Khakhra', hi: 'खाखरा'}, buyer: 'Office pantry'}, {
    en: 'Hello, I make khakhra at home and can give you {quantity} at {price}. It is easy to keep in the pantry and goes well with evening tea. Does this work for your office?',
    hi: 'नमस्ते, मैं घर पर खाखरा बनाती हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। इसे पैंट्री में रखना आसान है और यह शाम की चाय के साथ अच्छा लगता है। क्या यह आपके ऑफ़िस के लिए ठीक रहेगा?',
  }),
  ...example({product: {en: 'Jute bags', hi: 'जूट के थैले'}, buyer: 'Book shop'}, {
    en: 'Hello, I make jute bags at home and can give you {quantity} at {price}. Your readers could carry their books home in them. Would this suit your shop?',
    hi: 'नमस्ते, मैं घर पर जूट के थैले बनाती हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। आपके ग्राहक इनमें अपनी किताबें ले जा सकते हैं। क्या यह आपकी दुकान के लिए ठीक रहेगा?',
  }),
];
const fields = {en: {type: 'string'}, hi: {type: 'string'}};
const TRIES = 2;

/** The text, or nothing if the model can't write one that is allowed. Then the page uses its fixed words. */
export async function writeQuote({product, buyer}: QuoteRequest, options: Options): Promise<QuoteText | undefined> {
  const messages: Message[] = [{role: 'system', content: SYSTEM}, ...EXAMPLES, {role: 'user', content: ask(product, buyer)}];
  for (let i = 0; i < TRIES; i += 1) {
    const written = await askModel<Written>(messages, fields, options);
    const text = {en: neat(written.en), hi: neat(written.hi)};
    const problem = problemWith(text, product);
    if (!problem) return text;
    messages.push(
      {role: 'assistant', content: JSON.stringify(text)},
      {role: 'user', content: `This can't be used. Problem in ${problem}. Write both again and follow every rule.`},
    );
  }
}
