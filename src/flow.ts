// The order of the screens. Screens only read from here.
import type {Buyer} from './data/story';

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
  | {type: 'heard' | 'unclear' | 'confirm' | 'showBuyers' | 'makeQuote' | 'send'}
  | {type: 'biggerOrder' | 'join' | 'notNow' | 'offer' | 'noThanks'}
  | {type: 'choose'; buyer: Buyer['id']};

/** One entry in the chat. The last one is the screen she is on. */
export type Moment = {step: Step; buyer?: Buyer['id']};
export type Flow = {moments: Moment[]; hasTapped: boolean};

export const firstFlow: Flow = {moments: [{step: 'start'}], hasTapped: false};

const next: Record<Step, Partial<Record<FlowEvent['type'], Step>>> = {
  start: {unclear: 'unclear'},
  listening: {heard: 'readback', unclear: 'unclear'},
  readback: {confirm: 'card'},
  unclear: {},
  card: {showBuyers: 'buyers'},
  buyers: {choose: 'cost'},
  cost: {makeQuote: 'quote'},
  quote: {send: 'done'},
  done: {biggerOrder: 'group'},
  group: {join: 'counter', notNow: 'done'},
  counter: {offer: 'done', noThanks: 'done'},
};

export function flowReducer(flow: Flow, event: FlowEvent): Flow {
  const {moments} = flow;
  const now = moments[moments.length - 1];

  if (event.type === 'listen') {
    if (now.step === 'listening') return flow;
    return {moments: [...moments, {step: 'listening', buyer: now.buyer}], hasTapped: true};
  }
  if (event.type === 'back') {
    const canGoBack = now.step === 'listening' || now.step === 'quote';
    return canGoBack ? {...flow, moments: moments.slice(0, -1)} : flow;
  }

  const step = next[now.step][event.type];
  if (!step) return flow;
  const buyer = event.type === 'choose' ? event.buyer : now.buyer;
  // Listening is a moment, not a message, so it doesn't stay in the chat.
  const kept = now.step === 'listening' ? moments.slice(0, -1) : moments;
  return {...flow, moments: [...kept, {step, buyer}]};
}
