import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findCommand} from '../src/commands.ts';
import {sampleDetails} from '../src/data/story.ts';
import {words} from '../src/data/words.ts';
import {dealAt, firstFlow, flowReducer, mainEvent, type Flow, type FlowEvent} from '../src/flow.ts';
import {makeDeal} from '../src/logic/deal.ts';
import {KINDS, type Details} from '../src/logic/note.ts';

const product = {hi: 'नींबू का अचार', en: 'Lemon pickle', kind: 'lemon_pickle' as const};
const heard = (details: Partial<Details>, said = 'note'): FlowEvent => ({type: 'heard', note: {said, details}});
const play = (...events: FlowEvent[]) => events.reduce<Flow>(flowReducer, firstFlow);
const last = (flow: Flow) => flow.moments[flow.moments.length - 1];

test('a missing price gets one question, and the answer completes the note', () => {
  const asked = play({type: 'listen'}, heard({product, kgPerWeek: 10}));
  assert.equal(last(asked).step, 'unclear');
  const done = [{type: 'listen'} as const, heard({pricePerKg: 165}, '165')].reduce<Flow>(flowReducer, asked);
  assert.equal(last(done).step, 'readback');
  assert.deepEqual(last(done).note?.details, {product, kgPerWeek: 10, pricePerKg: 165});
});

test('her details stay with the later screens', () => {
  const flow = play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165}), {type: 'confirm'}, {type: 'showBuyers'});
  assert.equal(last(flow).step, 'buyers');
  assert.equal(last(flow).note?.details.pricePerKg, 165);
});

test('saying it again after the read-back starts with nothing', () => {
  const flow = play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165}), {type: 'listen'}, heard({pricePerKg: 200}));
  assert.equal(last(flow).step, 'unclear');
  assert.deepEqual(last(flow).note?.details, {pricePerKg: 200});
});

test('cancel goes back to the question with the details kept', () => {
  const flow = play({type: 'listen'}, heard({product}), {type: 'listen'}, {type: 'back'});
  assert.equal(last(flow).step, 'unclear');
  assert.deepEqual(last(flow).note?.details, {product});
});

test('a late answer does nothing after she has cancelled', () => {
  const flow = play({type: 'listen'}, {type: 'back'}, heard({product}));
  assert.equal(last(flow).step, 'start');
});

/** Goes on with the main button until the quote, the end, or a step that has none */
function goOn(flow: Flow, steps: number): Flow {
  for (let i = 0; i < steps; i += 1) {
    const event = mainEvent(flow);
    if (!event) break;
    flow = flowReducer(flow, event);
  }
  return flow;
}
const tell = (details: Partial<Details>) => play({type: 'listen'}, heard({...sampleDetails, ...details}));
const steps = (flow: Flow) => flow.moments.map(({step}) => step).join(' ');

test('the sample story goes through every screen, once', () => {
  const flow = goOn(tell({}), 20);
  assert.equal(steps(flow), 'start readback card buyers cost done group counter done');
  assert.equal(mainEvent(flow), undefined);
});

test('₹150 never gets a quote. The page offers ₹165, and then the quote opens', () => {
  const loss = goOn(tell({pricePerKg: 150}), 3);
  assert.equal(last(loss).step, 'cost');
  assert.equal(dealAt(last(loss))?.check.status, 'loss');
  assert.equal(flowReducer(loss, {type: 'makeQuote'}), loss);
  const safe = flowReducer(loss, {type: 'usePrice'});
  assert.deepEqual([last(safe).step, last(safe).note?.details.pricePerKg], ['cost', 165]);
  assert.equal(last(flowReducer(safe, {type: 'makeQuote'})).step, 'quote');
});

test('₹160 is not a loss, but there is no quote yet', () => {
  const low = goOn(tell({pricePerKg: 160}), 3);
  assert.equal(dealAt(last(low))?.check.status, 'low');
  assert.equal(flowReducer(low, {type: 'makeQuote'}), low);
});

test('when her buyer does not pay the safe price, she sees the buyers who do', () => {
  const canteen = [{type: 'confirm'}, {type: 'showBuyers'}, {type: 'choose', buyer: 'canteen'}] satisfies FlowEvent[];
  const flow = canteen.reduce<Flow>(flowReducer, play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 150})));
  const next = flowReducer(flow, {type: 'usePrice'}); // the canteen pays ₹160 for lemon pickle
  assert.equal(last(next).step, 'buyers');
  assert.ok(dealAt(last(next))!.matches.every(({paysUpTo}) => paysUpTo >= 165));
});

test('a price that nobody pays offers the most that a buyer pays', () => {
  const flow = goOn(tell({pricePerKg: 300}), 2);
  assert.deepEqual(mainEvent(flow), {type: 'usePrice'});
  assert.equal(last(flowReducer(flow, {type: 'usePrice'})).note?.details.pricePerKg, 190);
});

test('the counter-offer she accepts becomes her price', () => {
  const flow = goOn(tell({}), 20);
  assert.equal(last(flow).note?.details.pricePerKg, 175);
});

test('"first" is the first card she sees, and "hostel" is clear only when one hostel is shown', () => {
  const lemons = goOn(play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165})), 2);
  const say = (flow: Flow, said: string) => findCommand(last(flow), said, mainEvent(flow));
  assert.deepEqual(say(lemons, 'पहला वाला'), {type: 'choose', buyer: 'women'});
  assert.deepEqual(say(lemons, 'हॉस्टल'), {type: 'choose', buyer: 'women'});
  assert.deepEqual(say(lemons, 'सबसे पास वाला'), {type: 'choose', buyer: 'store'});
  assert.equal(say(lemons, 'कैंटीन'), undefined); // it isn't on the screen
  const cheap = goOn(play({type: 'listen'}, heard({...sampleDetails, pricePerKg: 165, kgPerWeek: 8})), 2);
  const shown = dealAt(last(cheap))!.matches.map(({id}) => id);
  if (shown.includes('hostel') && shown.includes('women')) assert.equal(say(cheap, 'हॉस्टल'), undefined);
});

test('asking for a quote at a loss repeats the warning', () => {
  const loss = goOn(tell({pricePerKg: 150}), 3);
  assert.deepEqual(findCommand(last(loss), 'कोटेशन बनाइए', mainEvent(loss)), {type: 'play'});
  assert.deepEqual(findCommand(last(loss), 'हाँ', mainEvent(loss)), {type: 'usePrice'});
});

test('no screen ever says undefined, NaN or a minus sign, whatever she sells', () => {
  for (const kind of KINDS) {
    for (const pricePerKg of [1, 90, 155, 160, 168, 180, 300, 455, 2500]) {
      for (const kgPerWeek of [0.5, 9, 20, 59, 200]) {
        const details = {product: {...sampleDetails.product, kind}, kgPerWeek, pricePerKg};
        const {matches} = makeDeal(details);
        const deal = makeDeal(details, matches[0]?.id);
        const {group, counter, check} = deal;
        const lines = [
          words.readback.say(details), words.buyers.none(deal), words.cost.say(deal), words.cost.result(check.profitPerKg),
          words.cost.perWeek(deal), words.counter.say(counter), words.counter.why(check), words.quote.say(deal), words.quote.forBuyer(deal),
          ...(matches.length > 0 ? [words.buyers.say(matches), words.buyers.which(matches), words.buyers.show(matches.length)] : []),
          ...(group ? [words.group.wants(group), words.group.why(group), words.group.share(group), words.group.total(group)] : []),
        ];
        const text = JSON.stringify(lines);
        // perWeek is shown only for a safe price
        const isBad = /undefined|NaN|Infinity|\[object/.test(text) || (check.status === 'safe' && text.includes('₹-'));
        assert.equal(isBad, false, `${kind} ${kgPerWeek} kg at ₹${pricePerKg}: ${text}`);
      }
    }
  }
});
