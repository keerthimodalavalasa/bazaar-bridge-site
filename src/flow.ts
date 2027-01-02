// The order of the screens. Screens only read from here.
import {makerOf, makers, type MakerId} from './data/makers.ts';
import type {BuyerId} from './data/story.ts';
import type {AmountQuestion} from './logic/amount.ts';
import {findSale, makeDeal, type Deal, type Sale} from './logic/deal.ts';
import {isComplete, type Details, type Heard} from './logic/note.ts';
import {hasAllCosts, START_RATE, type Costs} from './logic/price.ts';
import type {QuoteText} from './logic/quote.ts';

export type Step =
  | 'start'
  | 'sample' // a sample maker's note plays
  | 'listening'
  | 'readback'
  | 'unclear'
  | 'ask' // one question about her costs or an offer
  | 'costs' // her costs, read back
  | 'cost' // what she earns or loses
  | 'buyers'
  | 'quote'
  | 'done'
  | 'group'
  | 'counter';

/** A number that she can change with the buttons or the ruler, without a new question */
export type Field = 'perWeek' | 'price' | 'make' | 'minutes' | 'rate' | 'deliver' | 'offered';

export type FlowEvent =
  | {type: 'listen'} // she taps the microphone
  | {type: 'playSample'; maker: MakerId}
  | {type: 'back'} // Cancel while listening, or one step back from the quote
  | {type: 'heard'; note: Heard} // what her note or her answer says
  | {type: 'answer'; amount: number} // a button that answers the question
  | {type: 'set'; field: Field; value: number}
  | {type: 'confirm' | 'showBuyers' | 'changePrice' | 'changeCosts' | 'send'}
  | {type: 'choose'; buyer: BuyerId}
  | {type: 'written'; text: QuoteText} // the words of the quote are there
  | {type: 'usePrice'} // she takes the price that the page suggests, because hers doesn't work
  | {type: 'biggerOrder' | 'join' | 'notNow' | 'lowerPrice' | 'another' | 'offer' | 'noThanks'};

/** One step of the story. The last one is the page she is on. */
export type Moment = {
  step: Step;
  buyer?: BuyerId;
  /** Her words, and the details she gave so far */
  note?: Heard;
  /** What one lot costs her, as far as she has said */
  costs?: Partial<Costs>;
  /** The question that she answers now */
  asked?: AmountQuestion;
  /** Her last answer, in her words */
  said?: string;
  /** That answer had no clear amount in it, so the same question comes again */
  isUnclear?: boolean;
  /** What the buyer offers for one lot */
  offered?: number;
  quoteText?: QuoteText;
  /** What she answered to the offer or to the big order */
  answer?: 'yes' | 'no';
  /** She has just changed a number here, so the page waits a moment before it reads the line again */
  isChanged?: boolean;
};
export type Flow = {
  moments: Moment[];
  hasTapped: boolean;
  /** She came back to a message she already heard, so it isn't read aloud again */
  wentBack: boolean;
};

export const firstFlow: Flow = {moments: [{step: 'start'}], hasTapped: false, wentBack: false};

/** These come on top of a step. They don't stay in the story as steps. */
const PASSING: readonly Step[] = ['listening', 'sample', 'quote'];
export const isMessage = ({step}: Moment) => !PASSING.includes(step);

const next: Record<Step, Partial<Record<FlowEvent['type'], Step>>> = {
  start: {},
  sample: {confirm: 'readback'},
  listening: {},
  readback: {confirm: 'costs'},
  unclear: {},
  ask: {notNow: 'done'},
  costs: {confirm: 'cost', changeCosts: 'ask'},
  cost: {showBuyers: 'buyers', changeCosts: 'costs'},
  buyers: {choose: 'quote', changePrice: 'cost'},
  quote: {send: 'done'},
  done: {biggerOrder: 'group', lowerPrice: 'ask'},
  group: {join: 'done', notNow: 'done'},
  counter: {offer: 'done', another: 'ask', noThanks: 'done'},
};

/** Who can buy it. This needs only her note. */
export const saleAt = ({note, buyer}: Moment): Sale | undefined =>
  note && isComplete(note.details) ? findSale(note.details, buyer) : undefined;

/** All the numbers about money. They need her note and all of her costs. */
export function dealAt(moment: Moment): Deal | undefined {
  const sale = saleAt(moment);
  return sale && hasAllCosts(moment.costs) ? makeDeal(sale, moment.costs, moment.offered) : undefined;
}

/** What she would earn in a week with each of the buyers */
export const earnsWith = ({details, costs}: Deal, buyer: BuyerId) => makeDeal(findSale(details, buyer), costs).profitPerWeek;

/**
 * The price to use instead, when hers isn't safe or when nobody pays it.
 * None, if her price is fine, or if no buyer pays a safe price.
 */
export function betterPrice(moment: Moment): number | undefined {
  const deal = dealAt(moment);
  if (!deal || moment.step !== 'cost') return;
  const {check, matches, most} = deal;
  if (check.status !== 'safe') return check.lowestSafe;
  if (matches.length === 0 && most >= check.lowestSafe) return most;
}

const withDetails = (note: Heard | undefined, details: Partial<Details>): Heard | undefined =>
  note && {...note, details: {...note.details, ...details}};

/** Her costs for this product, if she has already said them. She still confirms them again. */
function knownCosts(moments: Moment[], {details}: Heard): Costs | undefined {
  const told = moments.findLast(({costs}) => hasAllCosts(costs));
  const name = ({product}: Heard['details']) => product?.en.toLowerCase();
  if (!told?.note || !hasAllCosts(told.costs) || told.costs.isSample) return;
  return name(told.note.details) === name(details) ? told.costs : undefined;
}

/** What it costs, then her time, then carrying, then all three read back. A buyer's offer goes straight to the answer. */
function afterAnswer({buyer, note, costs, asked}: Moment, amount: number | undefined, said?: string): Moment {
  const kept: Moment = {step: 'ask', buyer, note, costs, said};
  if (amount === undefined) return {...kept, asked, isUnclear: true};
  switch (asked) {
    case 'make':
      return {...kept, asked: 'time', costs: {make: amount}};
    case 'time':
      return {...kept, asked: 'deliver', costs: {...costs, minutes: amount, rate: START_RATE}};
    case 'deliver':
      return {...kept, step: 'costs', costs: {...costs, deliver: amount}};
    default:
      return {...kept, step: 'counter', offered: amount};
  }
}

/** The screen after a button */
function afterButton(now: Moment, event: FlowEvent, step: Step): Moment {
  const kept: Moment = {step, buyer: now.buyer, note: now.note, costs: now.costs};
  switch (event.type) {
    case 'confirm':
      // Without her costs there is nothing to read back, so they are asked first
      return step === 'costs' && !hasAllCosts(now.costs) ? {...kept, step: 'ask', costs: undefined, asked: 'make'} : kept;
    case 'choose':
      return {...kept, buyer: event.buyer};
    case 'changeCosts':
      return step === 'ask' ? {...kept, costs: undefined, asked: 'make'} : kept;
    case 'changePrice':
      return {...kept, buyer: undefined};
    case 'lowerPrice':
    case 'another':
      return {...kept, asked: 'offer'};
    case 'offer': {
      const suggest = dealAt(now)?.counter?.suggest;
      return suggest === undefined ? kept : {...kept, note: withDetails(now.note, {price: suggest})};
    }
    default:
      return kept;
  }
}

/** Where she can change which number, and how low it can go */
const FIELDS: Partial<Record<Step, Partial<Record<Field, number>>>> = {
  readback: {perWeek: 0.5, price: 1},
  costs: {make: 0, minutes: 0, rate: 0, deliver: 0},
  cost: {price: 1},
  counter: {offered: 1},
};
const MOST: Record<Field, number> = {
  perWeek: 100_000, price: 100_000, make: 100_000, minutes: 7 * 24 * 60, rate: 1000, deliver: 100_000, offered: 100_000,
};

function withNumber(now: Moment, field: Field, wanted: number): Moment | undefined {
  const least = FIELDS[now.step]?.[field];
  if (least === undefined || !Number.isFinite(wanted)) return;
  const value = Math.min(MOST[field], Math.max(least, wanted));
  const changed: Moment = {...now, isChanged: true};
  if (field === 'offered') return {...changed, offered: value};
  if (field === 'perWeek' || field === 'price') return {...changed, note: withDetails(now.note, {[field]: value})};
  return {...changed, costs: {...now.costs, [field]: value}};
}

export function flowReducer(flow: Flow, event: FlowEvent): Flow {
  const {moments} = flow;
  const now = moments[moments.length - 1];
  const before = moments.filter(isMessage);

  switch (event.type) {
    case 'listen': {
      if (now.step === 'listening') return flow;
      // After a question she answers only that, so the page keeps what she already said
      const {buyer, note, costs, asked} = now;
      const listening: Moment =
        now.step === 'ask' ? {step: 'listening', buyer, note, costs, asked}
        : now.step === 'unclear' ? {step: 'listening', note}
        : {step: 'listening'};
      return {moments: [...before, listening], hasTapped: true, wentBack: false};
    }

    case 'playSample': {
      const maker = makers.find(({id}) => id === event.maker)!;
      return {moments: [...before, {step: 'sample', note: maker.note}], hasTapped: true, wentBack: false};
    }

    case 'back':
      return isMessage(now) ? flow : {...flow, moments: moments.slice(0, -1), wentBack: true};

    case 'heard': {
      if (now.step !== 'listening') return flow;
      if (now.asked) return {...flow, moments: [...before, afterAnswer(now, event.note.amount, event.note.said)], wentBack: false};
      const note: Heard = {...event.note, details: {...now.note?.details, ...event.note.details}};
      const moment: Moment = isComplete(note.details)
        ? {step: 'readback', note, costs: knownCosts(moments, note)}
        : {step: 'unclear', note};
      return {...flow, moments: [...before, moment], wentBack: false};
    }

    case 'answer':
      return now.step === 'ask' ? {...flow, moments: [...moments, afterAnswer(now, event.amount)], wentBack: false} : flow;

    case 'set': {
      const changed = withNumber(now, event.field, event.value);
      return changed ? {...flow, moments: [...moments.slice(0, -1), changed], hasTapped: true, wentBack: false} : flow;
    }

    case 'usePrice': {
      const price = betterPrice(now);
      if (price === undefined) return flow;
      const moment: Moment = {step: 'cost', note: withDetails(now.note, {price}), costs: now.costs};
      return {...flow, moments: [...moments, moment], wentBack: false};
    }

    case 'written':
      return now.step === 'quote' && !now.quoteText
        ? {...flow, moments: [...moments.slice(0, -1), {...now, quoteText: event.text}]}
        : flow;
  }

  const deal = dealAt(now);
  // Only a low offer can be refused before it is known. Her costs are needed.
  if (event.type === 'notNow' && now.step !== 'group' && now.asked !== 'offer') return flow;
  // There is never a buyer or a quote for a price that isn't safe for her, and she hears the quote before it goes out
  if ((event.type === 'showBuyers' || event.type === 'choose') && deal?.check.status !== 'safe') return flow;
  if (event.type === 'showBuyers' && deal?.matches.length === 0) return flow;
  if (event.type === 'send' && !now.quoteText) return flow;
  if (event.type === 'biggerOrder' && !deal?.group) return flow;

  // She can also say "no" to the question about the offer, while the microphone is on
  const step = next[now.asked ? 'ask' : now.step][event.type];
  if (!step) return flow;
  const answer = event.type === 'offer' || event.type === 'join' ? 'yes' : event.type === 'noThanks' ? 'no' : undefined;
  const kept = (now.step === 'quote' || now.step === 'sample' || now.step === 'listening' ? before : moments)
    .map((moment): Moment => (moment === now && answer ? {...moment, answer} : moment));
  const moment = afterButton(now, event, step);
  // The sample maker's costs come with her note
  const costs = now.step === 'sample' ? makerOf(now.note)?.costs : moment.costs;
  return {...flow, moments: [...kept, {...moment, costs}], wentBack: false};
}

/** What the main button of this step does. Speaking does the same. Nothing means: a new voice note. */
export function mainEvent({moments}: Flow): FlowEvent | undefined {
  const now = moments[moments.length - 1];
  const deal = dealAt(now);
  switch (now.step) {
    case 'sample':
    case 'readback':
    case 'costs':
      return {type: 'confirm'};
    case 'cost':
      if (betterPrice(now) !== undefined) return {type: 'usePrice'};
      // No buyer pays a safe price, so only other costs could help
      return {type: deal && deal.matches.length > 0 ? 'showBuyers' : 'changeCosts'};
    case 'buyers': {
      const best = deal?.matches[0];
      return best && {type: 'choose', buyer: best.id};
    }
    case 'quote':
      return now.quoteText && {type: 'send'};
    case 'done': {
      // The bigger order and the buyer who asks for less come once in each story. Then she can start a new one.
      const thisStory = moments.slice(moments.findLastIndex(({step}) => step === 'readback'));
      const had = (wanted: Step) => thisStory.some(({step}) => step === wanted);
      if (!had('counter')) return {type: 'lowerPrice'};
      return deal?.group && !had('group') ? {type: 'biggerOrder'} : undefined;
    }
    case 'group':
      return {type: 'join'};
    case 'counter':
      return {type: 'offer'};
  }
}
