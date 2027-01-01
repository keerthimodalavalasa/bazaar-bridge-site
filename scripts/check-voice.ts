// Has Sarvam AI read sentences with numbers aloud, turns the sound back into words, and checks that every number is right.
// It uses the key and costs a few rupees. Run it with: npm run check:voice
// To listen to them yourself, give it a folder for the sounds: npm run check:voice -- notes/voice
import {mkdirSync, writeFileSync} from 'node:fs';
import {hear, say} from '../server/sarvam.ts';
import {words} from '../src/data/words.ts';
import {findSale, makeDeal} from '../src/logic/deal.ts';
import type {Details} from '../src/logic/note.ts';
import {sentencesOf} from '../src/logic/sentences.ts';

const key = process.env.SARVAM_API_KEY;
if (!key) throw new Error('Put SARVAM_API_KEY in .env first');
const folder = process.argv[2];
if (folder) mkdirSync(folder, {recursive: true});

const cases: [details: Details, make: number, deliver: number, offer: number][] = [
  [{product: {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle'}, kgPerWeek: 20, pricePerKg: 180}, 140, 15, 150],
  [{product: {hi: 'नींबू का अचार', en: 'Lemon pickle', kind: 'lemon_pickle'}, kgPerWeek: 12.5, pricePerKg: 167.5}, 118, 7.5, 145],
  [{product: {hi: 'गाय का घी', en: 'Cow ghee', kind: 'ghee'}, kgPerWeek: 5, pricePerKg: 799}, 1140.55, 0, 650],
  [{product: {hi: 'बेसन के लड्डू', en: 'Besan laddu', kind: 'sweets'}, kgPerWeek: 48, pricePerKg: 349}, 219, 36, 299],
  [{product: {hi: 'मूंग पापड़', en: 'Moong papad', kind: 'papad'}, kgPerWeek: 100, pricePerKg: 205}, 189, 9, 204],
];
const numbersIn = (text: string) => (text.replace(/(\d),(?=\d)/g, '$1').match(/\d+(\.\d+)?/g) ?? []).map(Number);
const lines = new Set<string>();
for (const [details, makePerKg, deliverPerKg, offer] of cases) {
  const sale = findSale(details);
  const deal = makeDeal({...sale, buyer: sale.matches[0]}, {makePerKg, deliverPerKg}, offer);
  const all = [
    words.readback.say(details),
    words.ask.say('deliver', false, {makePerKg}),
    words.costs.say(deal.costs),
    words.cost.say(deal),
    words.quote.say(words.quote.message(deal, words.quote.standard(details.product))),
    ...(sale.matches.length > 0 ? [words.buyers.say(sale.matches)] : []),
    ...(deal.group ? [words.group.wants(deal.group), words.group.why(deal.group)] : []),
    ...(deal.counter ? [words.counter.say(deal.counter)] : []),
  ];
  for (const {hi} of all) for (const sentence of sentencesOf(hi)) if (numbersIn(sentence).length > 0) lines.add(sentence);
}

// "एक किलो" can come back as "1 किलो"
const SMALL = [1, 2, 3];

let right = 0;
const times: number[] = [];
const waiting = [...lines].entries();
await Promise.all(
  Array.from({length: 5}, async () => {
    for (const [i, line] of waiting) {
      try {
        const start = performance.now();
        const sound = await say(line, {key});
        times.push(performance.now() - start);
        if (folder) writeFileSync(`${folder}/${i + 1}.mp3`, sound);
        const heard = await hear(new Blob([new Uint8Array(sound)], {type: 'audio/mpeg'}), {key, asked: 'price'});
        const [wanted, got] = [numbersIn(line), numbersIn(heard)];
        const isRight = wanted.every((number) => got.includes(number)) && got.every((number) => wanted.includes(number) || SMALL.includes(number));
        if (isRight) right += 1;
        console.log(`${isRight ? 'ok   ' : 'WRONG'} ${i + 1}. ${line}${isRight ? '' : `\n      heard: ${heard}`}`);
      } catch (problem) {
        console.log(`FAIL  ${i + 1}. ${line}\n      ${String(problem)}`);
      }
    }
  }),
);
times.sort((a, b) => a - b);
console.log(`${right} of ${lines.size} sentences have every number right. Half are ready in ${Math.round(times[times.length >> 1])} ms, the slowest in ${Math.round(times.at(-1) ?? 0)} ms.`);
process.exit(right === lines.size ? 0 : 1);
