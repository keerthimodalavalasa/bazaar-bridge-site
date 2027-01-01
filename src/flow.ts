// The order of the screens. Screens only read from here.
import {sampleCosts, type BuyerId} from './data/story.ts';
import type {MoneyQuestion} from './logic/amount.ts';
import {findSale, makeDeal, type Deal, type Sale} from './logic/deal.ts';
import {isComplete, type Heard} from './logic/note.ts';
import {hasAllCosts, type Costs} from './logic/price.ts';
import type {QuoteText} from './logic/quote.ts';

export type Step =
  | 'start'
  | 'listening'
  | 'readback'
  | 'unclear'
  | 'card'
  | 'buyers'
  | 'ask' // one question about money
  | 'costs' // her two costs, read back
  | 'cost'
  | 'quote'
  | 'done'
  | 'group'
  | 'counter';

export type FlowEvent =
  | {type: 'listen'} // she taps the microphone
  | {type: 'back'} // Cancel while listening, or close the quote
  | {type: 'heard'; note: Heard} // what her note or her answer says
  | {type: 'answer'; perKg: number} // a button that answers the question about money
  | {type: 'confirm' | 'showBuyers' | 'changeCosts' | 'send'}
  | {type: 'makeQuote'; text?: QuoteText}
  | {type: 'usePrice'} // she takes the price that the page suggests, because hers doesn't work
  | {type: 'biggerOrder' | 'join' | 'notNow' | 'lowerPrice' | 'another' | 'offer' | 'noThanks'}
  | {type: 'choose'; buyer: BuyerId};

/** One entry in the chat. The last one is the screen she is on. */
export type Moment = {
  step: Step;
  buyer?: BuyerId;
  /** Her words, and the details she gave so far */
  note?: Heard;
  /** What one kilo costs her, as far as she has said */
  costs?: Partial<Costs>;
  /** The question about money that she answers now */
  asked?: MoneyQuestion;
  /** Her last answer about money, in her words */
  said?: string;
  /** That answer had no clear amount in it, so the same question comes again */
  isUnclear?: boolean;
  /** What the buyer offers for one kilo */
  offered?: number;
  /** The words of the quote. They stay with the cost check, so that opening it again shows the same text. */
  quoteText?: QuoteText;
  /** She accepted the counter-offer */
  isAccepted?: boolean;
};
export type Flow = {
  moments: Moment[];
  hasTapped: boolean;
  /** She came back to a message she already heard, so it isn't read aloud again */
  wentBack: boolean;
};

export const firstFlow: Flow = {moments: [{step: 'start'}], hasTapped: false, wentBack: false};

/** Listening and the quote sheet sit on top of the chat. They don't stay in it as messages. */
export const isMessage = ({step}: Moment) => step !== 'listening' && step !== 'quote';

const next: Record<Step, Partial<Record<FlowEvent['type'], Step>>> = {
  start: {},
  listening: {},
  readback: {confirm: 'card'},
  unclear: {},
  card: {showBuyers: 'buyers'},
  buyers: {choose: 'ask'},
  ask: {notNow: 'done'},
  costs: {confirm: 'cost', changeCosts: 'ask'},
  cost: {makeQuote: 'quote', changeCosts: 'ask'},
  quote: {send: 'done'},
  done: {biggerOrder: 'group', lowerPrice: 'ask'},
  group: {join: 'ask', notNow: 'done'},
  counter: {offer: 'done', another: 'ask', noThanks: 'done'},
};

/** Who can buy it. This needs only her note. */
export const saleAt = ({note, buyer}: Moment): Sale | undefined =>
  note && isComplete(note.details) ? findSale(note.details, buyer) : undefined;

/** All the numbers about money. They need her note and both of her costs. */
export function dealAt(moment: Moment): Deal | undefined {
  const sale = saleAt(moment);
  return sale && hasAllCosts(moment.costs) ? makeDeal(sale, moment.costs, moment.offered) : undefined;
}

/** The price to use instead, when nobody pays hers or when it isn't safe for her. None, if no buyer pays a safe price. */
export function betterPrice(moment: Moment): number | undefined {
  const sale = saleAt(moment);
  const check = dealAt(moment)?.check;
  if (!sale || sale.most < (check?.lowestSafe ?? 1)) return;
  if (moment.step === 'buyers' && sale.matches.length === 0) return sale.most;
  if (moment.step === 'cost' && check && check.status !== 'safe') return check.lowestSafe;
}

/** Does the buyer she chose pay that price too? */
export const buyerPays = (moment: Moment, pricePerKg: number) => (saleAt(moment)?.buyer?.paysUpTo ?? 0) >= pricePerKg;

const withPrice = (note: Heard | undefined, pricePerKg: number): Heard | undefined =>
  note && {...note, details: {...note.details, pricePerKg}};

/** Her costs for this product, if she has already said them. She still confirms them again. */
function knownCosts(moments: Moment[], {isSample, details}: Heard): Costs | undefined {
  const told = moments.findLast(({costs}) => hasAllCosts(costs));
  const name = ({product}: Heard['details']) => product?.en.toLowerCase();
  if (isSample || !told?.note || !hasAllCosts(told.costs) || told.costs.isSample) return;
  return name(told.note.details) === name(details) ? told.costs : undefined;
}

/** Making, then delivery, then both read back. A buyer's offer goes straight to the answer. */
function afterAnswer({buyer, note, costs, asked}: Moment, perKg: number | undefined, said?: string): Moment {
  const kept = {buyer, note, costs, said};
  if (perKg === undefined) return {...kept, step: 'ask', asked, isUnclear: true};
  if (asked === 'make') return {...kept, step: 'ask', asked: 'deliver', costs: {makePerKg: perKg}};
  if (asked === 'deliver') return {...kept, step: 'costs', costs: {...costs, deliverPerKg: perKg}};
  return {...kept, step: 'counter', offered: perKg};
}

/** The screen after a button */
function afterButton(now: Moment, event: FlowEvent, step: Step): Moment {
  const kept: Moment = {step, buyer: now.buyer, note: now.note, costs: now.costs};
  switch (event.type) {
    case 'choose': {
      const costs = hasAllCosts(now.costs) ? now.costs : now.note?.isSample ? sampleCosts : undefined;
      const chosen = {...kept, buyer: event.buyer, costs};
      return costs ? {...chosen, step: 'costs'} : {...chosen, asked: 'make'};
    }
    case 'changeCosts':
      return {...kept, costs: undefined, asked: 'make'};
    case 'lowerPrice':
    case 'join':
    case 'another':
      return {...kept, asked: 'offer'};
    case 'offer': {
      const suggest = dealAt(now)?.counter?.suggest;
      return suggest === undefined ? kept : {...kept, note: withPrice(now.note, suggest)};
    }
    case 'makeQuote':
      return {...kept, quoteText: event.text};
    default:
      return kept;
  }
}

export function flowReducer(flow: Flow, event: FlowEvent): Flow {
  const {moments} = flow;
  const now = moments[moments.length - 1];

  if (event.type === 'listen') {
    if (now.step === 'listening') return flow;
    // After a question she answers only that, so the page keeps what she already said
    const {buyer, note, costs, asked} = now;
    const listening: Moment =
      now.step === 'ask' ? {step: 'listening', buyer, note, costs, asked}
      : now.step === 'unclear' ? {step: 'listening', note}
      : {step: 'listening'};
    return {moments: [...moments.filter(isMessage), listening], hasTapped: true, wentBack: false};
  }
  if (event.type === 'back') {
    return isMessage(now) ? flow : {...flow, moments: moments.slice(0, -1), wentBack: true};
  }

  if (event.type === 'heard') {
    if (now.step !== 'listening') return flow;
    const before = moments.filter(isMessage);
    if (now.asked) return {...flow, moments: [...before, afterAnswer(now, event.note.perKg, event.note.said)], wentBack: false};
    const note: Heard = {...event.note, details: {...now.note?.details, ...event.note.details}};
    const moment: Moment = isComplete(note.details)
      ? {step: 'readback', note, costs: knownCosts(moments, note)}
      : {step: 'unclear', note};
    return {...flow, moments: [...before, moment], wentBack: false};
  }
  if (event.type === 'answer') {
    return now.step === 'ask' ? {...flow, moments: [...moments, afterAnswer(now, event.perKg)], wentBack: false} : flow;
  }

  if (event.type === 'usePrice') {
    const price = betterPrice(now);
    if (price === undefined) return flow;
    const step = now.step === 'cost' && buyerPays(now, price) ? 'cost' : 'buyers';
    return {...flow, moments: [...moments, {step, buyer: now.buyer, note: withPrice(now.note, price), costs: now.costs}], wentBack: false};
  }

  const deal = dealAt(now);
  // Only a low offer can be refused before it is known. Her costs are needed.
  if (event.type === 'notNow' && now.step !== 'group' && now.asked !== 'offer') return flow;
  // There is never a quote for a price that isn't safe for her
  if (event.type === 'makeQuote' && deal?.check.status !== 'safe') return flow;
  if (event.type === 'biggerOrder' && !deal?.group) return flow;

  // She can also say "no" to the question about the offer, while the microphone is on
  const step = next[now.asked ? 'ask' : now.step][event.type];
  if (!step) return flow;
  const done = event.type === 'offer' ? {isAccepted: true} : event.type === 'makeQuote' ? {quoteText: event.text} : {};
  const kept = moments.filter(isMessage).map((moment) => (moment === now ? {...moment, ...done} : moment));
  return {...flow, moments: [...kept, afterButton(now, event, step)], wentBack: false};
}

/** What the main button of this step does. Speaking does the same. Nothing means: a new voice note. */
export function mainEvent({moments}: Flow): FlowEvent | undefined {
  const now = moments[moments.length - 1];
  const deal = dealAt(now);
  switch (now.step) {
    case 'readback':
    case 'costs':
      return {type: 'confirm'};
    case 'card':
      return {type: 'showBuyers'};
    case 'buyers': {
      const best = saleAt(now)?.matches[0];
      if (best) return {type: 'choose', buyer: best.id};
      return betterPrice(now) ? {type: 'usePrice'} : undefined;
    }
    case 'cost':
      if (deal?.check.status === 'safe') return {type: 'makeQuote'};
      // No buyer pays a safe price, so only other costs could help
      return {type: betterPrice(now) ? 'usePrice' : 'changeCosts'};
    case 'quote':
      return {type: 'send'};
    case 'done': {
      // The bigger order and the buyer who asks for less come once in each story. Then she can start a new one.
      const thisStory = moments.slice(moments.findLastIndex(({step}) => step === 'readback'));
      const had = (wanted: Step) => thisStory.some(({step}) => step === wanted);
      if (deal?.group && !had('group')) return {type: 'biggerOrder'};
      return had('counter') ? undefined : {type: 'lowerPrice'};
    }
    case 'group':
      return {type: 'join'};
    case 'counter':
      return {type: 'offer'};
  }
}
