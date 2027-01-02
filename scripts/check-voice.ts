// Has Sarvam AI read sentences with numbers aloud, turns the sound back into words, and checks that every number is right.
// It uses the key and costs a few rupees. Run it with: npm run check:voice
// To listen to them yourself, give it a folder for the sounds: npm run check:voice -- notes/voice
import {mkdirSync, writeFileSync} from 'node:fs';
import {hear, say} from '../server/sarvam.ts';
import {makers} from '../src/data/makers.ts';
import {words} from '../src/data/words.ts';
import {findSale, makeDeal, sampleOffer} from '../src/logic/deal.ts';
import type {Details} from '../src/logic/note.ts';
import {START_RATE} from '../src/logic/price.ts';
import {sentencesOf} from '../src/logic/sentences.ts';

const key = process.env.SARVAM_API_KEY;
if (!key) throw new Error('Put SARVAM_API_KEY in .env first');
const folder = process.argv[2];
if (folder) mkdirSync(folder, {recursive: true});

const cases: [details: Details, make: number, minutes: number, deliver: number, offer: number][] = [
  [{product: {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle'}, perWeek: 20, price: 180}, 100, 40, 15, 150],
  [{product: {hi: 'नींबू का अचार', en: 'Lemon pickle', kind: 'lemon_pickle'}, perWeek: 12.5, price: 167.5}, 98, 25, 7.5, 145],
  [{product: {hi: 'गाय का घी', en: 'Cow ghee', kind: 'ghee'}, perWeek: 5, price: 799}, 640.55, 75, 0, 650],
  [{product: {hi: 'बेसन के लड्डू', en: 'Besan laddu', kind: 'sweets'}, perWeek: 48, price: 349}, 179, 50, 36, 299],
  [{product: {hi: 'मूंग पापड़', en: 'Moong papad', kind: 'papad'}, perWeek: 100, price: 205}, 139, 50, 9, 204],
  ...makers.map(({note, costs}): (typeof cases)[number] => [note.details as Details, costs.make, costs.minutes, costs.deliver, sampleOffer(note.details.price!)]),
];
const numbersIn = (text: string) => (text.replace(/(\d),(?=\d)/g, '$1').match(/\d+(\.\d+)?/g) ?? []).map(Number);
const lines = new Set<string>();
for (const [details, make, minutes, deliver, offer] of cases) {
  const {product} = details;
  const sale = findSale(details);
  const deal = makeDeal({...sale, buyer: sale.matches[0]}, {make, minutes, rate: START_RATE, deliver}, offer);
  const all = [
    words.readback.say(details),
    words.ask.say('time', product, false, {make}),
    words.ask.say('deliver', product, false, {make, minutes}),
    words.costs.say(product, deal.costs, deal.check),
    words.cost.say(deal),
    words.quote.say(words.quote.message(deal, words.quote.standard(details.product))),
    ...(sale.matches.length > 0 ? [words.buyers.say(sale.matches)] : []),
    ...(deal.group ? [words.group.wants(product, deal.group), words.group.why(product, deal.group), words.group.share(product, deal.group)] : []),
    ...(deal.counter ? [words.counter.say(product, deal.counter)] : []),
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
