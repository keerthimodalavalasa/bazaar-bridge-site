// The order of the screens. Screens only read from here.
import {story, type Buyer} from './data/story.ts';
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
  | {type: 'biggerOrder' | 'join' | 'notNow' | 'offer' | 'noThanks'}
  | {type: 'choose'; buyer: Buyer['id']};

/** One entry in the chat. The last one is the screen she is on. */
export type Moment = {
  step: Step;
  buyer?: Buyer['id'];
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
  done: {biggerOrder: 'group'},
  group: {join: 'counter', notNow: 'done'},
  counter: {offer: 'done', noThanks: 'done'},
};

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

  const step = next[now.step][event.type];
  if (!step) return flow;
  const buyer = event.type === 'choose' ? event.buyer : now.buyer;
  const kept = moments
    .filter(isMessage)
    .map((moment) => (moment === now && event.type === 'offer' ? {...moment, isAccepted: true} : moment));
  return {...flow, moments: [...kept, {step, buyer, note: now.note}], wentBack: false};
}

/** What the main button of this step does. Speaking does the same. Nothing means: a new voice note. */
export function mainEvent({moments}: Flow): FlowEvent | undefined {
  const now = moments[moments.length - 1];
  switch (now.step) {
    case 'readback':
      return {type: 'confirm'};
    case 'card':
      return {type: 'showBuyers'};
    case 'buyers':
      return {type: 'choose', buyer: story.buyers[0].id}; // the best match
    case 'cost':
      return {type: 'makeQuote'};
    case 'quote':
      return {type: 'send'};
    case 'done': {
      // The bigger order comes once in each story. After that she can start a new one.
      const thisStory = moments.slice(moments.findLastIndex(({step}) => step === 'readback'));
      return thisStory.some(({step}) => step === 'group') ? undefined : {type: 'biggerOrder'};
    }
    case 'group':
      return {type: 'join'};
    case 'counter':
      return {type: 'offer'};
  }
}
