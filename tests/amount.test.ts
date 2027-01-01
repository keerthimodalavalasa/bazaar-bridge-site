import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkAmount, shortAmount, type AmountReading, type MoneyQuestion} from '../src/logic/amount.ts';

const short = (asked: MoneyQuestion, expected: Record<string, number | undefined>) => {
  for (const [said, perKg] of Object.entries(expected)) assert.equal(shortAmount(said, asked), perKg, said);
};

test('a simple answer about her costs needs no AI', () => {
  short('make', {
    '140': 140,
    '₹140।': 140,
    '१४० रुपये': 140,
    '142.5 रुपये': 142.5,
    '1 किलो बनाने में 140 रुपये लगते हैं।': 140,
    'एक किलो पर 140 रुपये खर्च आता है': 140,
    '140 रुपये 1 किलो का': 140,
    '140 rupees per kg': 140,
    'It costs me about 140 rupees.': 140,
  });
});

test('the cost of a batch is divided by its kilos', () => {
  short('make', {'20 किलो में 2800 रुपये': 140, '2800 for 20 kg': 140, '20 kg ka 2800': 140, '3 किलो में 100 रुपये लगते हैं': 33.33});
});

test('anything else goes to the AI', () => {
  short('make', {
    '': undefined,
    'पता नहीं': undefined,
    '140 150': undefined,
    '140 से 150': undefined,
    '140 किलो': undefined,
    'पाव किलो में 40 रुपये': undefined,
    '140 रुपये पैकेट': undefined,
    '140 नहीं': undefined,
    '0': undefined,
    '5 किलो 20 किलो 2800': undefined,
  });
});

test('only delivery can cost nothing', () => {
  short('deliver', {'कुछ नहीं।': 0, 'मुफ़्त': 0, 'फ्री': 0, 'No cost': 0, '0': 0, '0 रुपये': 0, '15 रुपये': 15, 'नहीं': undefined});
  short('make', {'कुछ नहीं': undefined, '0 रुपये': undefined});
  short('offer', {'कुछ नहीं': undefined, '0': undefined});
});

test('an offer for several kilos is asked again, because it can mean two things', () => {
  short('offer', {'150': 150, 'वो 150 रुपये देना चाहते हैं': 150, '1 किलो का 150': 150, '20 किलो 150 रुपये': undefined});
});

const reading = (changes: Partial<AmountReading>): AmountReading => ({rupees: 95, rupees_for: 'not_said', kilos: null, ...changes});

test('an amount that she did not say never gets through', () => {
  const said = 'आम और तेल मिलाकर 95 रुपये';
  assert.equal(checkAmount(reading({}), said, 'make'), 95);
  assert.equal(checkAmount(reading({rupees: 99}), said, 'make'), undefined);
  assert.equal(checkAmount(reading({rupees: null}), said, 'make'), undefined);
  assert.equal(checkAmount(reading({rupees_for: 'other'}), said, 'make'), undefined);
});

test('a batch needs its own kilos in the answer, and is never the price of one kilo', () => {
  const said = 'पिछली बार 12 किलो बनाया तो 1500 रुपये लगे';
  assert.equal(checkAmount(reading({rupees: 1500, rupees_for: 'several_kg', kilos: 12}), said, 'make'), 125);
  assert.equal(checkAmount(reading({rupees: 1500, rupees_for: 'several_kg', kilos: 10}), said, 'make'), undefined);
  assert.equal(checkAmount(reading({rupees: 1500, rupees_for: 'several_kg'}), said, 'make'), undefined);
  assert.equal(checkAmount(reading({rupees: 1500}), said, 'make'), undefined);
  assert.equal(checkAmount(reading({rupees: 1500, rupees_for: '1kg'}), said, 'make'), undefined);
});

test('a smaller weight becomes one kilo only if she said that weight', () => {
  const half = reading({rupees: 70, rupees_for: '500g'});
  assert.equal(checkAmount(half, 'आधा किलो में तेल वगैरह 70 रुपये', 'make'), 140);
  assert.equal(checkAmount(half, 'तेल वगैरह 70 रुपये', 'make'), undefined);
});

test('a buyer who takes many kilos can still offer a price for one', () => {
  const said = 'वो बोले 20 किलो लेंगे, 150 के भाव से';
  assert.equal(checkAmount(reading({rupees: 150, rupees_for: '1kg'}), said, 'offer'), 150);
  assert.equal(checkAmount(reading({rupees: 150, rupees_for: 'several_kg', kilos: 20}), said, 'offer'), undefined);
});
