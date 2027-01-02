// What her note says, checked by plain code. The AI only points at words and numbers in the note.
// A number that she didn't say never gets through, and then the page asks one question.

/** What sort of food it is, so that it can be matched with buyers. The AI picks one of these. */
export const KINDS = [
  'mango_pickle', 'lemon_pickle', 'other_pickle', 'papad', 'sweets', 'snacks', 'spices', 'ghee', 'bakery', 'other',
] as const;
/** Other goods. The sample makers sell them, and plain code knows some by name. */
export const GOODS = ['clay_cups', 'leaf_plates', 'dupattas', 'garlands', 'mushrooms', 'incense'] as const;
export type Kind = (typeof KINDS)[number] | (typeof GOODS)[number];

type InBoth = {hi: string; en: string};
/** How she counts and prices it */
export type Unit = {
  /** Her price is for this many: 1, or 100 for small things */
  lot: 1 | 100;
  one: InBoth;
  many: InBoth;
  /** "On every one", because the Hindi word changes its ending there */
  onEach: InBoth;
};
export const KILO_UNIT: Unit = {
  lot: 1, one: {hi: 'किलो', en: 'kg'}, many: {hi: 'किलो', en: 'kg'}, onEach: {hi: 'हर किलो पर', en: 'on every kg'},
};

/** Without a unit it is sold by the kilo. Every spoken note is. */
export type Product = {hi: string; en: string; kind: Kind; unit?: Unit};
export const unitOf = ({unit}: Pick<Product, 'unit'>) => unit ?? KILO_UNIT;
/** price: for one lot of its unit */
export type Details = {product: Product; perWeek: number; price: number};
export type Question = 'product' | 'quantity' | 'price';

/** One note: her words, and the details that are safe to use */
export type Heard = {
  said: string;
  details: Partial<Details>;
  /** Her answer to a question about her costs or an offer: rupees for one lot, or minutes */
  amount?: number;
  isSample?: boolean;
};

export const QUESTIONS: readonly Question[] = ['product', 'quantity', 'price'];

/** The first detail that is still missing. Nothing means: all three are there. */
export function nextQuestion({product, perWeek, price}: Partial<Details>): Question | undefined {
  if (!product) return 'product';
  if (perWeek === undefined) return 'quantity';
  if (price === undefined) return 'price';
}

export const isComplete = (details: Partial<Details>): details is Details => nextQuestion(details) === undefined;

/** Foods that plain code knows by their English name. The AI's own group is only for the rest. */
const KNOWN: [RegExp, Kind][] = [
  [/\bmango\b.*\b(pickle|achar|achaar)\b/, 'mango_pickle'],
  [/\b(lemon|lime|nimbu)\b.*\b(pickle|achar|achaar)\b/, 'lemon_pickle'],
  [/\b(pickles?|achar|achaar)\b/, 'other_pickle'],
  [/\b(papad|papads|papadum|poppadom)\b/, 'papad'],
  [/\b(laddu|laddoo|ladoo|barfi|burfi|chikki|halwa|peda|sweets?)\b/, 'sweets'],
  [/\b(namkeen|chakli|murukku|chips|mathri|sev|bhujia|mixture)\b/, 'snacks'],
  [/\b(masala|turmeric|spices?|(chill?i|coriander|cumin) powder)\b/, 'spices'],
  [/^(\w+ )?ghee$/, 'ghee'],
  [/\b(cakes?|biscuits?|cookies?|bread|rusk)\b/, 'bakery'],
  [/\bmushrooms?\b/, 'mushrooms'],
  [/\b(incense|agarbatt?i)\b/, 'incense'],
];

/** The group of a food, which decides who can buy it */
export const kindOf = (name: string, reading?: string): Kind =>
  KNOWN.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ?? KINDS.find((kind) => kind === reading) ?? 'other';

/** A name of a food, and not a number, a sentence or an address */
export const isFoodName = ({hi, en}: Pick<Product, 'hi' | 'en'>) =>
  /^[\p{Script=Devanagari}\s-]{2,40}$/u.test(hi) && /^[a-z][a-z\s'-]{1,39}$/i.test(en);

/** What the AI gives back for a note */
export type Reading = {
  product_words: string | null;
  product_hi: string | null;
  product_en: string | null;
  product_kind: Kind;
  quantity: number | null;
  quantity_unit: 'kg' | 'g' | 'other' | 'not_said';
  quantity_period: 'week' | 'day' | 'month' | 'not_said';
  price_rupees: number | null;
  price_for: '1kg' | '500g' | '250g' | '100g' | 'packet_or_lot' | 'not_said';
};

export const MAX_KG = 10_000;
export const MAX_RUPEES = 100_000;

/** Lower case, 0 to 9 for Hindi digits, 1200 for 1,200, and only words and numbers */
export const tidy = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replaceAll('\u093c', '') // the dot under a letter
    .replaceAll('\u0901', '\u0902') // हाँ and हां
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/(?<=\d),(?=\d)/g, '')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ') // a full stop, but not the one in 3.5
    .replace(/(\d)(?=[^\d.\s])|([^\d.\s])(?=\d)/gu, '$& ') // 20kg and ₹180
    .replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ')
    .trim();

export const wordsIn = (text: string) => tidy(text).split(' ').filter(Boolean);
export const isNumber = (word: string) => /^\d+(\.\d+)?$/.test(word);

/** Says if a number is in the note. Each one can be used once, so 20 kilos can't become ₹20 as well. */
export function taker(said: string) {
  const numbers = wordsIn(said).filter(isNumber).map(Number);
  return (value: number | null) => {
    const at = value === null ? -1 : numbers.indexOf(value);
    if (at >= 0) numbers.splice(at, 1);
    return at >= 0;
  };
}

export const isIn = (value: number, max: number) => Number.isFinite(value) && value > 0 && value <= max;

export const KILO = 'किलो, किलोग्राम, kilo, kilos, kg, kgs, kilogram';
export const SMALL = 'है, हैं, जी, हाँ, बस, ok, yes, ji, hai, only, its, it, is';
const ANSWER_WORDS: Record<Exclude<Question, 'product'>, Set<string>> = {
  quantity: new Set(wordsIn(`${KILO}, ${SMALL}, हफ़्ते, हफ्ता, में, हर, week, weekly, a, per, every, hafte, mein, me, har`)),
  price: new Set(wordsIn(`${KILO}, ${SMALL}, रुपये, रुपए, रुपया, रूपये, का, प्रति, rupees, rupee, rs, rupaye, per, a, ka, ₹`)),
};

/** "180" or "180 रुपये" after a question. The AI isn't needed for that. */
export function shortAnswer(said: string, asked?: Question): Partial<Details> | undefined {
  if (!asked || asked === 'product') return;
  const words = wordsIn(said);
  const numbers = words.filter(isNumber).map(Number);
  if (numbers.length !== 1 || !words.every((word) => isNumber(word) || ANSWER_WORDS[asked].has(word))) return;
  const [value] = numbers;
  if (asked === 'quantity') return isIn(value, MAX_KG) ? {perWeek: value} : undefined;
  return isIn(value, MAX_RUPEES) ? {price: value} : undefined;
}

// A price for less than a kilo needs the word for that weight in the note
export const WEIGHTS = {
  '1kg': {perKg: 1, words: undefined},
  not_said: {perKg: 1, words: undefined},
  '500g': {perKg: 2, words: 'आधा, आधे, आधी, half, aadha, adha, 500'},
  '250g': {perKg: 4, words: 'पाव, quarter, pav, paav, 250'},
  '100g': {perKg: 10, words: '100'},
} as const;

const clean = (name: string | null) => name?.trim().replace(/\s+/g, ' ') ?? '';

/** Keeps only what is really in the note. Anything unclear is left out, so the page asks for it. */
export function checkReading(reading: Reading, said: string): Partial<Details> {
  const details: Partial<Details> = {};
  const words = new Set(wordsIn(said));
  const take = taker(said);

  const name = clean(reading.product_en);
  const product = {hi: clean(reading.product_hi), en: name, kind: kindOf(name, reading.product_kind)};
  const productWords = wordsIn(reading.product_words ?? '');
  const isSaid = productWords.length > 0 && productWords.every((word) => words.has(word));
  if (isSaid && isFoodName(product)) details.product = product;

  const {quantity, quantity_unit: unit, quantity_period: period} = reading;
  const isPerWeek = period === 'week' || period === 'not_said';
  if (quantity !== null && take(quantity) && isPerWeek && (unit === 'kg' || unit === 'g')) {
    const kg = unit === 'g' ? quantity / 1000 : quantity;
    if (isIn(kg, MAX_KG)) details.perWeek = kg;
  }

  const {price_rupees: rupees, price_for: priceFor} = reading;
  if (rupees !== null && take(rupees) && priceFor !== 'packet_or_lot') {
    const weight = WEIGHTS[priceFor];
    const perKg = Math.round(rupees * weight.perKg * 100) / 100;
    const isWeightSaid = !weight.words || wordsIn(weight.words).some((word) => words.has(word));
    if (isWeightSaid && isIn(perKg, MAX_RUPEES)) details.price = perKg;
  }
  return details;
}
