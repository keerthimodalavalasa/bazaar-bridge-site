// The model's words are used only if they have no number, no claim and both blanks.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makers} from '../src/data/makers.ts';
import {words} from '../src/data/words.ts';
import {findSale, makeDeal} from '../src/logic/deal.ts';
import {KINDS, type Product} from '../src/logic/note.ts';
import {neat, problemWith} from '../src/logic/quote.ts';

const product: Product = {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle'};
const costs = {make: 100, minutes: 40, rate: 60, deliver: 10};
const good = {
  en: 'Hello, I make mango pickle at home and can give you {quantity} at {price}. It goes well with a lunch thali. Does this suit you?',
  hi: 'नमस्ते, मैं घर पर आम का अचार बनाती हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। यह थाली के साथ अच्छा लगता है। क्या यह आपके लिए ठीक रहेगा?',
};
const inEnglish = (from: string, to: string) => problemWith({...good, en: good.en.replace(from, to)}, product);
const inHindi = (from: string, to: string) => problemWith({...good, hi: good.hi.replace(from, to)}, product);

test('a good text is used', () => {
  assert.equal(problemWith(good, product), undefined);
});

test('a changed or added number never gets through', () => {
  assert.match(inEnglish('{price}', '₹170 per kg')!, /\{price\}/);
  assert.match(inEnglish('{quantity}', '25 kg a week')!, /\{quantity\}/);
  assert.ok(inEnglish('{price}', '{price}, or ₹170 for a big order'));
  assert.ok(inEnglish('a lunch thali', 'lunch for 40 students'));
  assert.ok(inEnglish('a lunch thali', 'twenty thalis'));
  assert.ok(inEnglish('{quantity}', 'half of {quantity}'));
  assert.ok(inHindi('{price}', '₹170 प्रति किलो'));
  assert.ok(inHindi('थाली', '४० थालियों'));
  assert.ok(inHindi('थाली', 'सौ थालियों'));
});

test('each blank is there exactly once, in both languages', () => {
  assert.ok(inEnglish('{quantity}', 'some'));
  assert.ok(inEnglish('{quantity}', '{price}'));
  assert.ok(inHindi('{price}', '{price} {price}'));
  assert.ok(inHindi('{price}', '{दाम}'));
});

test('a claim or a promise that she never made is refused', () => {
  for (const words of ['It is fresh.', 'It is FSSAI certified.', 'The first jar is free!', 'I can deliver it.', 'Pay me in advance.', 'It is the best.']) {
    assert.ok(inEnglish('It goes well with a lunch thali.', words), words);
  }
  for (const words of ['यह शुद्ध है।', 'यह ताज़ा है।', 'मैं इसे भेज दूँगी।', 'इसके पास लाइसेंस है।', 'पैसे बाद में दीजिए।']) {
    assert.ok(inHindi('यह थाली के साथ अच्छा लगता है।', words), words);
  }
});

test('words that only look like a claim or a number are fine', () => {
  assert.equal(inEnglish('a lunch thali', 'a simple lunch. The pickle is easy to serve to everyone, often'), undefined);
  assert.equal(inHindi('थाली', 'कॉलेज की थाली'), undefined);
  assert.equal(inHindi('थाली', 'दोपहर की थाली'), undefined);
});

test('another food, another alphabet, a link and a very long text are refused', () => {
  assert.match(inEnglish('mango pickle', 'lemon pickle')!, /product/);
  assert.match(inHindi('आम का अचार', 'नींबू का अचार')!, /product/);
  assert.equal(inHindi('आम का अचार बनाती', 'आम के अचार को बनाती'), undefined); // the same food, with another ending
  assert.ok(inEnglish('Hello', 'नमस्ते'));
  assert.ok(inHindi('नमस्ते', 'Hello'));
  assert.ok(inEnglish('Hello', 'See www.example.com/quote'));
  assert.ok(inEnglish('Hello', 'Hello '.repeat(60)));
  assert.ok(problemWith({en: neat(undefined), hi: neat(null)}, product));
});

test('her own name for the food may have any word in it', () => {
  const ghee = {hi: 'शुद्ध घी', en: 'Pure ghee', kind: 'ghee' as const};
  const text = (extra: string) => ({
    en: `Hello, I make pure ghee at home and can give you {quantity} at {price}.${extra} Does this suit you?`,
    hi: 'नमस्ते, मैं घर पर शुद्ध घी बनाती हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। क्या यह ठीक रहेगा?',
  });
  assert.equal(problemWith(text(''), ghee), undefined);
  assert.ok(problemWith(text(' It is very pure.'), ghee));
});

test('the page puts her own numbers in the blanks', () => {
  const deal = makeDeal(findSale({product, perWeek: 50, price: 180}, 'canteen'), costs);
  const {en, hi} = words.quote.message(deal, good);
  assert.match(en, /give you 20 kg a week at ₹180 per kg\./); // the canteen needs 20 of her 50 kilos
  assert.match(hi, /हफ़्ते में 20 किलो, ₹180 प्रति किलो के दाम पर/);
  assert.deepEqual([...en.matchAll(/\d+/g)].map(String), ['20', '180']);
});

test('our fixed wording keeps the same rules, also for the six makers', () => {
  for (const goods of [...KINDS.map((kind) => ({...product, kind})), ...makers.map(({note}) => note.details.product!)]) {
    const text = words.quote.standard(goods);
    assert.equal(problemWith(text, goods), undefined);
    assert.equal(text.isStandard, true);
  }
});
