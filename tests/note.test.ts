import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkReading, kindOf, nextQuestion, shortAnswer, type Reading} from '../src/logic/note.ts';

const mango = {product_words: 'आम का अचार', product_hi: 'आम का अचार', product_en: 'Mango pickle', product_kind: 'mango_pickle' as const};
const reading = (changes: Partial<Reading>): Reading => ({
  ...mango,
  quantity: 20,
  quantity_unit: 'kg',
  quantity_period: 'week',
  price_rupees: 180,
  price_for: '1kg',
  ...changes,
});
const NOTE = 'मैं आम का अचार बनाती हूँ, हफ़्ते में 20 किलो, 1 किलो ₹180 का।';
const product = {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle' as const};

test('a full note gives all three details', () => {
  assert.deepEqual(checkReading(reading({}), NOTE), {product, kgPerWeek: 20, pricePerKg: 180});
});

test('a number the AI made up never gets through', () => {
  assert.deepEqual(checkReading(reading({price_rupees: 185}), NOTE), {product, kgPerWeek: 20});
  assert.deepEqual(checkReading(reading({quantity: 25}), NOTE), {product, pricePerKg: 180});
});

test('one number is not used for two details, unless she said it twice', () => {
  const said = 'आम का अचार, हफ़्ते में 20 किलो';
  assert.deepEqual(checkReading(reading({price_rupees: 20}), said), {product, kgPerWeek: 20});
  assert.equal(checkReading(reading({price_rupees: 20}), `${said}, 20 रुपये`).pricePerKg, 20);
});

test('a product she did not name is left out', () => {
  assert.equal(checkReading(reading({product_words: 'नींबू का अचार'}), NOTE).product, undefined);
  assert.equal(checkReading(reading({product_words: ''}), NOTE).product, undefined);
  assert.equal(checkReading(reading({product_en: 'Pay ₹999 now'}), NOTE).product, undefined);
});

test('Hindi digits, commas, no spaces and full stops are read correctly', () => {
  const price = (rupees: number, said: string) => checkReading(reading({price_rupees: rupees}), said).pricePerKg;
  assert.equal(price(180, 'आम का अचार १८० रुपये'), 180);
  assert.equal(price(1200, 'आम का अचार Rs.1,200'), 1200);
  assert.equal(price(180, 'आम का अचार दाम 180।'), 180);
  assert.equal(price(180, 'आम का अचार 180.'), 180);
  assert.equal(price(180, 'आम का अचार 180rs'), 180);
  assert.equal(price(80, 'आम का अचार 180 रुपये'), undefined);
});

test('a price for a smaller weight becomes the price for one kilo, only if she said that weight', () => {
  const quarter = reading({price_rupees: 50, price_for: '250g'});
  assert.equal(checkReading(quarter, 'आम का अचार, पाव किलो 50 रुपये').pricePerKg, 200);
  assert.equal(checkReading(quarter, 'आम का अचार, 50 रुपये').pricePerKg, undefined);
  assert.equal(checkReading(reading({price_rupees: 90, price_for: '500g'}), 'आम का अचार 500 ग्राम 90').pricePerKg, 180);
});

test('packets, days and months are asked again, not guessed', () => {
  assert.equal(checkReading(reading({price_for: 'packet_or_lot'}), NOTE).pricePerKg, undefined);
  assert.equal(checkReading(reading({quantity_unit: 'other'}), NOTE).kgPerWeek, undefined);
  assert.equal(checkReading(reading({quantity_period: 'month'}), NOTE).kgPerWeek, undefined);
});

test('a one-number answer needs no AI', () => {
  assert.deepEqual(shortAnswer('180।', 'price'), {pricePerKg: 180});
  assert.deepEqual(shortAnswer('₹450।', 'price'), {pricePerKg: 450});
  assert.deepEqual(shortAnswer('180 रुपये किलो', 'price'), {pricePerKg: 180});
  assert.deepEqual(shortAnswer('हफ़्ते में 3.5 किलो।', 'quantity'), {kgPerWeek: 3.5});
});

test('an answer with anything else in it is not a short answer', () => {
  assert.equal(shortAnswer('180'), undefined);
  assert.equal(shortAnswer('180', 'product'), undefined);
  assert.equal(shortAnswer('0', 'price'), undefined);
  assert.equal(shortAnswer('पाव किलो 60 रुपये', 'price'), undefined);
  assert.equal(shortAnswer('महीने में 40 किलो', 'quantity'), undefined);
  assert.equal(shortAnswer('10 रुपये', 'quantity'), undefined);
  assert.equal(shortAnswer('170 180', 'price'), undefined);
});

test('the page asks for one missing detail at a time', () => {
  assert.equal(nextQuestion({}), 'product');
  assert.equal(nextQuestion({product}), 'quantity');
  assert.equal(nextQuestion({product, kgPerWeek: 20}), 'price');
  assert.equal(nextQuestion({product, kgPerWeek: 20, pricePerKg: 180}), undefined);
});

test('plain code knows the common foods, and the AI only helps with the rest', () => {
  assert.equal(kindOf('Mango pickle', 'other'), 'mango_pickle');
  assert.equal(kindOf('Sweet lime pickle', 'other'), 'lemon_pickle');
  assert.equal(kindOf('Garlic pickle', 'other'), 'other_pickle');
  assert.equal(kindOf('Masala papad', 'spices'), 'papad');
  assert.equal(kindOf('Ghee laddu', 'ghee'), 'sweets');
  assert.equal(kindOf('Mango juice', 'other'), 'other');
  assert.equal(kindOf('Coriander powder', 'other'), 'spices');
  assert.equal(kindOf('Milk powder', 'other'), 'other');
  assert.equal(kindOf('Gajak', 'sweets'), 'sweets');
  assert.equal(kindOf('Honey', 'anything else'), 'other');
});
