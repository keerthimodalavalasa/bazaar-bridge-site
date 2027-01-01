// The order of the screens. Screens only read from here.
import type {BuyerId} from './data/story.ts';
import {makeDeal, type Deal} from './logic/deal.ts';
import {isComplete, type Heard} from './logic/note.ts';

export type Step =
  | 'start'
  | 'listening'
  | 'readback'
  | 'unclear'
  | 'card'
  | 'buyers'
  | 'cost'
  | 'quote'
  | 'done'
  | 'group'
  | 'counter';

export type FlowEvent =
  | {type: 'listen'} // she taps the microphone
  | {type: 'back'} // Cancel while listening, or close the quote
  | {type: 'heard'; note: Heard} // what her note says
  | {type: 'confirm' | 'showBuyers' | 'makeQuote' | 'send'}
  | {type: 'usePrice'} // she takes the price that the page suggests, because hers doesn't work
  | {type: 'biggerOrder' | 'join' | 'notNow' | 'lowerPrice' | 'offer' | 'noThanks'}
  | {type: 'choose'; buyer: BuyerId};

/** One entry in the chat. The last one is the screen she is on. */
export type Moment = {
  step: Step;
  buyer?: BuyerId;
  /** Her words, and the details she gave so far */
  note?: Heard;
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
  buyers: {choose: 'cost'},
  cost: {makeQuote: 'quote'},
  quote: {send: 'done'},
  done: {biggerOrder: 'group', lowerPrice: 'counter'},
  group: {join: 'counter', notNow: 'done'},
  counter: {offer: 'done', noThanks: 'done'},
};

/** All the numbers for a screen, worked out from her own note */
export const dealAt = ({note, buyer}: Moment): Deal | undefined =>
  note && isComplete(note.details) ? makeDeal(note.details, buyer) : undefined;

/** The price to use instead, when nobody pays hers or when it isn't safe for her */
export function betterPrice(moment: Moment): number | undefined {
  const deal = dealAt(moment);
  if (moment.step === 'buyers') return deal?.mostPaid;
  if (moment.step === 'cost' && deal && deal.check.status !== 'safe') return deal.check.lowestSafe;
}

/** Does the buyer she chose pay that price too? */
export const buyerPays = (moment: Moment, pricePerKg: number) => (dealAt(moment)?.buyer?.paysUpTo ?? 0) >= pricePerKg;

const withPrice = (note: Heard | undefined, pricePerKg: number): Heard | undefined =>
  note && {...note, details: {...note.details, pricePerKg}};

export function flowReducer(flow: Flow, event: FlowEvent): Flow {
  const {moments} = flow;
  const now = moments[moments.length - 1];

  if (event.type === 'listen') {
    if (now.step === 'listening') return flow;
    // After a question she answers only that, so the page keeps what she already said
    const note = now.step === 'unclear' ? now.note : undefined;
    const listening: Moment = {step: 'listening', buyer: now.buyer, note};
    return {moments: [...moments.filter(isMessage), listening], hasTapped: true, wentBack: false};
  }
  if (event.type === 'back') {
    return isMessage(now) ? flow : {...flow, moments: moments.slice(0, -1), wentBack: true};
  }

  if (event.type === 'heard') {
    if (now.step !== 'listening') return flow;
    const note: Heard = {...event.note, details: {...now.note?.details, ...event.note.details}};
    const step = isComplete(note.details) ? 'readback' : 'unclear';
    return {...flow, moments: [...moments.filter(isMessage), {step, note}], wentBack: false};
  }

  if (event.type === 'usePrice') {
    const price = betterPrice(now);
    if (price === undefined) return flow;
    const step = now.step === 'cost' && buyerPays(now, price) ? 'cost' : 'buyers';
    return {...flow, moments: [...moments, {step, buyer: now.buyer, note: withPrice(now.note, price)}], wentBack: false};
  }

  const deal = dealAt(now);
  // There is never a quote for a price that isn't safe for her
  if (event.type === 'makeQuote' && deal?.check.status !== 'safe') return flow;
  if (event.type === 'biggerOrder' && !deal?.group) return flow;

  const step = next[now.step][event.type];
  if (!step) return flow;
  const buyer = event.type === 'choose' ? event.buyer : now.buyer;
  const kept = moments
    .filter(isMessage)
    .map((moment) => (moment === now && event.type === 'offer' ? {...moment, isAccepted: true} : moment));
  const note = event.type === 'offer' && deal ? withPrice(now.note, deal.counter.suggest) : now.note;
  return {...flow, moments: [...kept, {step, buyer, note}], wentBack: false};
}

/** What the main button of this step does. Speaking does the same. Nothing means: a new voice note. */
export function mainEvent({moments}: Flow): FlowEvent | undefined {
  const now = moments[moments.length - 1];
  const deal = dealAt(now);
  switch (now.step) {
    case 'readback':
      return {type: 'confirm'};
    case 'card':
      return {type: 'showBuyers'};
    case 'buyers': {
      const best = deal?.matches[0];
      if (best) return {type: 'choose', buyer: best.id};
      return betterPrice(now) ? {type: 'usePrice'} : undefined;
    }
    case 'cost':
      return {type: betterPrice(now) ? 'usePrice' : 'makeQuote'};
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
