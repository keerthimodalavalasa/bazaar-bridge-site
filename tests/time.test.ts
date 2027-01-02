import assert from 'node:assert/strict';
import {test} from 'node:test';
import {shortHeard} from '../src/logic/amount.ts';
import {minutesIn} from '../src/logic/time.ts';

test('a time in Hindi or English becomes minutes', () => {
  const said: [string, number][] = [
    ['45 मिनट', 45], ['2 घंटे', 120], ['दो घंटे लगते हैं', 120], ['डेढ़ घंटा', 90], ['ढाई घंटे', 150], ['आधा घंटा', 30],
    ['1 घंटा 45 मिनट', 105], ['एक घंटा और पंद्रह मिनट', 75], ['साढ़े तीन घंटे', 210], ['सवा घंटा', 75], ['सवा दो घंटे', 135], ['पौने दो घंटे', 105],
    ['४५ मिनट', 45], ['45 minutes', 45], ['1.5 hours', 90], ['half an hour', 30], ['an hour', 60], ['2 h 30 min', 150],
  ];
  for (const [text, minutes] of said) assert.equal(minutesIn(text), minutes, text);
});

test('the time for a batch is divided by its kilos', () => {
  assert.equal(minutesIn('20 किलो में 5 घंटे'), 15);
  assert.equal(minutesIn('5 hours for 20 kg'), 15);
  assert.equal(minutesIn('एक किलो में 40 मिनट'), 40);
});

test('a time that is not clear is asked again, never guessed', () => {
  for (const text of ['', 'पता नहीं', '45', '₹45', '1 से 2 घंटे', '2 घंटे 3 घंटे', 'घंटे', '0 मिनट', '900 घंटे', '20 किलो', '0 किलो में 5 घंटे']) {
    assert.equal(minutesIn(text), undefined, text);
  }
});

test('the question about her time is answered without the AI', () => {
  assert.deepEqual(shortHeard('45 मिनट', 'time'), {said: '45 मिनट', details: {}, amount: 45});
  assert.deepEqual(shortHeard('बहुत देर', 'time'), {said: 'बहुत देर', details: {}, amount: undefined});
});
