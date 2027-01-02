// One amount of money in her answer to one question: what a kilo costs her, or what a buyer offers.
// It works like note.ts: a number that she didn't say never gets through, and then the page asks again.
// Her time is one of these questions too. time.ts finds it.
import {
  isIn, isNumber, KILO, MAX_KG, MAX_RUPEES, QUESTIONS, shortAnswer, SMALL, taker, tidy, WEIGHTS, wordsIn,
  type Heard, type Question,
} from './note.ts';
import {minutesIn} from './time.ts';

/** make and deliver: her costs. offer: what the buyer wants to pay. */
export const MONEY_QUESTIONS = ['make', 'deliver', 'offer'] as const;
export type MoneyQuestion = (typeof MONEY_QUESTIONS)[number];

/** Everything the page can ask */
export type AmountQuestion = MoneyQuestion | 'time';
export type Asked = Question | AmountQuestion;
export const ASKED: readonly Asked[] = [...QUESTIONS, ...MONEY_QUESTIONS, 'time'];
export const isMoney = (asked?: Asked): asked is MoneyQuestion => MONEY_QUESTIONS.some((question) => question === asked);

const KILO_WORDS = new Set(wordsIn(KILO));
/** Words that don't change what the number means. Any other word goes to the AI. */
const HARMLESS = new Set(
  wordsIn(`${KILO}, ${SMALL}, एक, रुपये, रुपए, रुपया, रूपये, का, के, की, में, को, प्रति, पर, तक, लिए, ले, जाने, वो, वे, वह, मुझे, मेरा, कुल, सब,
    मिलाकर, जोड़कर, लगभग, करीब, खर्च, खर्चा, लागत, दाम, बनाने, पहुँचाने, पहुचाने, भेजने, खरीदार, लगता, लगते, लगती, लग, जाता, जाते, आता, आते,
    आती, पड़ता, पड़ते, पड़ती, देना, देंगे, देगा, दे, चाहते, चाहता, बोल, कह, रहे, रहा,
    rupees, rupee, rs, rupaye, a, one, per, for, to, the, about, total, cost, costs, me, make, making, deliver, delivery, buyer, they, he, she,
    offer, offers, pay, pays, will, ek, ka, ke, ki, mein, ko, lagta, lagte, aata, kharch, kharcha, banane, pahunchane, dena, denge, chahte`),
);
/** "Nothing", for a buyer who collects it */
const NOTHING = new Set(
  `0, शून्य, ज़ीरो, कुछ नहीं, कुछ भी नहीं, कुछ नहीं लगता, कोई खर्च नहीं, कोई खर्चा नहीं, मुफ़्त, मुफ़्त में, फ्री, फ्री में, zero, nothing, free, no cost,
    kuch nahi, kuch nahin`.split(',').map(tidy),
);

/** Her answer for one kilo. Only delivery can cost nothing. */
function forOneKilo(rupees: number, kilos: number, asked: MoneyQuestion): number | undefined {
  // "20 kilos for 150" from a buyer can mean two things, so the page asks again
  if (!isIn(kilos, MAX_KG) || (asked === 'offer' && kilos !== 1)) return;
  const perKg = Math.round((rupees / kilos) * 100) / 100;
  return isIn(perKg, MAX_RUPEES) || (asked === 'deliver' && rupees === 0) ? perKg : undefined;
}

/** "140 रुपये", "1 किलो में 140" or "20 किलो में 2800 रुपये". The AI isn't needed for these. */
export function shortAmount(said: string, asked: MoneyQuestion): number | undefined {
  if (asked === 'deliver' && NOTHING.has(tidy(said))) return 0;
  const words = wordsIn(said);
  if (!words.every((word) => isNumber(word) || HARMLESS.has(word))) return;
  const isKilos = (i: number) => KILO_WORDS.has(words[i + 1] ?? '');
  const numbers = words.flatMap((word, i) => (isNumber(word) ? [{value: Number(word), isKilos: isKilos(i)}] : []));
  const rupees = numbers.filter((number) => !number.isKilos);
  const kilos = numbers.filter((number) => number.isKilos);
  if (rupees.length !== 1 || kilos.length > 1) return;
  return forOneKilo(rupees[0].value, kilos[0]?.value ?? 1, asked);
}

/** A short answer to any question, found without the AI */
export function shortHeard(said: string, asked?: Asked): Heard | undefined {
  // Plain code always answers this one. Without a clear time the page asks again.
  if (asked === 'time') return {said, details: {}, amount: minutesIn(said)};
  if (isMoney(asked)) {
    const amount = shortAmount(said, asked);
    return amount === undefined ? undefined : {said, details: {}, amount};
  }
  const details = shortAnswer(said, asked);
  return details && {said, details};
}

/** What the AI gives back for an answer about money */
export type AmountReading = {
  rupees: number | null;
  rupees_for: '1kg' | '500g' | '250g' | '100g' | 'several_kg' | 'other' | 'not_said';
  kilos: number | null;
};

/** Keeps the amount only if she really said it. Plain code works out the price of one kilo. */
export function checkAmount({rupees, rupees_for: weight, kilos}: AmountReading, said: string, asked: MoneyQuestion): number | undefined {
  const take = taker(said);
  if (rupees === null || !take(rupees) || weight === 'other') return;
  if (weight === 'several_kg') return kilos !== null && take(kilos) ? forOneKilo(rupees, kilos, asked) : undefined;

  const words = wordsIn(said);
  // "20 kilos cost 2800" must not become ₹2800 for one kilo
  const hasMoreKilos = words.some((word, i) => isNumber(word) && word !== '1' && KILO_WORDS.has(words[i + 1] ?? ''));
  if (asked !== 'offer' && hasMoreKilos) return;
  const {perKg, words: weightWords} = WEIGHTS[weight];
  if (weightWords && !wordsIn(weightWords).some((word) => words.includes(word))) return;
  return forOneKilo(rupees * perKg, 1, asked);
}
