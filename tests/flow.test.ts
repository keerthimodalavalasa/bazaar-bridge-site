import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findCommand} from '../src/commands.ts';
import {sampleDetails} from '../src/data/story.ts';
import {words} from '../src/data/words.ts';
import {betterPrice, dealAt, firstFlow, flowReducer, mainEvent, saleAt, type Flow, type FlowEvent} from '../src/flow.ts';
import {MONEY_QUESTIONS} from '../src/logic/amount.ts';
import {findSale, makeDeal} from '../src/logic/deal.ts';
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

const then = (flow: Flow, ...events: FlowEvent[]) => events.reduce<Flow>(flowReducer, flow);
/** She speaks an answer to the question about money. Without a number it wasn't clear. */
const answer = (perKg?: number, said = 'answer'): FlowEvent[] => [{type: 'listen'}, {type: 'heard', note: {said, details: {}, perKg}}];

/** Goes on with the main button until the quote, the end, or a step that has none */
function goOn(flow: Flow, steps: number): Flow {
  for (let i = 0; i < steps; i += 1) {
    const event = mainEvent(flow);
    if (!event) break;
    flow = flowReducer(flow, event);
  }
  return flow;
}
/** The sample note, but at a price that is safe for her */
const safeNote: Details = {...sampleDetails, pricePerKg: 180};
const tell = (details: Partial<Details>, isSample?: boolean) =>
  play({type: 'listen'}, {type: 'heard', note: {said: 'note', details: {...safeNote, ...details}, isSample}});
const steps = (flow: Flow) => flow.moments.map(({step}) => step).join(' ');
/** Her note, the best buyer and her own costs, up to the cost check */
const withCosts = (details: Partial<Details>, make = 140, deliver = 15) =>
  then(goOn(tell(details), 3), ...answer(make), ...answer(deliver), {type: 'confirm'});

test('the sample story goes through every screen, once, with the sample costs', () => {
  const asked = goOn(tell(sampleDetails, true), 20);
  assert.equal(steps(asked), 'start readback card buyers costs cost cost done group ask');
  assert.deepEqual(last(asked).costs, {makePerKg: 140, deliverPerKg: 15, isSample: true});
  const flow = goOn(then(asked, {type: 'answer', perKg: 140}), 20);
  assert.equal(steps(flow), 'start readback card buyers costs cost cost done group ask counter done');
  assert.equal(mainEvent(flow), undefined);
});

test('the sample story warns her of a loss first, and only the safe price gets a quote, also on the landing page', () => {
  const loss = goOn(tell(sampleDetails, true), 4);
  assert.deepEqual([last(loss).step, dealAt(last(loss))?.check.status, mainEvent(loss)], ['cost', 'loss', {type: 'usePrice'}]);
  const safe = goOn(loss, 1);
  assert.deepEqual([last(safe).step, dealAt(last(safe))?.check.status, mainEvent(safe)], ['cost', 'safe', {type: 'makeQuote'}]);
  const {check, quote} = words.landing;
  assert.deepEqual([check.status, check.sum], ['loss', '₹150 − ₹155 = −₹5']);
  assert.deepEqual([quote.check.status, quote.details.pricePerKg], ['safe', last(safe).note?.details.pricePerKg]);
});

test('after her own note she is asked for both costs, and confirms them before she sees a profit', () => {
  const make = goOn(tell({}), 20);
  assert.deepEqual([last(make).step, last(make).asked, dealAt(last(make))], ['ask', 'make', undefined]);
  const deliver = then(make, ...answer(120));
  assert.deepEqual([last(deliver).step, last(deliver).asked, last(deliver).costs], ['ask', 'deliver', {makePerKg: 120}]);
  assert.equal(dealAt(last(deliver)), undefined);
  const both = then(deliver, ...answer(20));
  assert.deepEqual([last(both).step, last(both).costs], ['costs', {makePerKg: 120, deliverPerKg: 20}]);
  const cost = then(both, {type: 'confirm'});
  assert.equal(last(cost).step, 'cost');
  assert.equal(dealAt(last(cost))?.check.profitPerKg, 40);
});

test('an answer without a clear amount brings the same question again, and keeps the rest', () => {
  const deliver = then(goOn(tell({}), 20), ...answer(120), ...answer(undefined, 'पता नहीं'));
  const now = last(deliver);
  assert.deepEqual([now.step, now.asked, now.isUnclear, now.said, now.costs], ['ask', 'deliver', true, 'पता नहीं', {makePerKg: 120}]);
});

test('cancel while she answers goes back to the question', () => {
  const flow = then(goOn(tell({}), 20), ...answer(120), {type: 'listen'}, {type: 'back'});
  assert.deepEqual([last(flow).step, last(flow).asked, last(flow).costs], ['ask', 'deliver', {makePerKg: 120}]);
});

test('a buyer who collects it costs nothing', () => {
  const flow = then(goOn(tell({}), 20), ...answer(120), {type: 'answer', perKg: 0});
  assert.deepEqual([last(flow).step, last(flow).costs], ['costs', {makePerKg: 120, deliverPerKg: 0}]);
});

test('"change the costs" asks for both again', () => {
  for (const flow of [then(goOn(tell({}), 20), ...answer(120), ...answer(20)), withCosts({})]) {
    const asked = then(flow, {type: 'changeCosts'});
    assert.deepEqual([last(asked).step, last(asked).asked, last(asked).costs], ['ask', 'make', undefined]);
  }
});

test('her costs can not be skipped with "not now"', () => {
  const make = goOn(tell({}), 20);
  assert.equal(then(make, {type: 'notNow'}), make);
  assert.equal(last(then(make, {type: 'listen'}, {type: 'notNow'})).step, 'listening');
});

test('a new note for the same product keeps her costs, and reads them back. Another product asks again', () => {
  const same = goOn(then(withCosts({}), {type: 'listen'}, heard({...sampleDetails, pricePerKg: 185})), 3);
  assert.deepEqual([last(same).step, last(same).costs], ['costs', {makePerKg: 140, deliverPerKg: 15}]);
  const other = goOn(then(withCosts({}), {type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165})), 3);
  assert.deepEqual([last(other).step, last(other).asked, last(other).costs], ['ask', 'make', undefined]);
});

test('the sample costs never become her costs', () => {
  const sample = goOn(tell({}, true), 5);
  const own = goOn(then(sample, {type: 'listen'}, heard(sampleDetails)), 3);
  assert.deepEqual([last(own).step, last(own).asked], ['ask', 'make']);
});

test('₹150 never gets a quote. The page offers ₹165, and then the quote opens', () => {
  const loss = withCosts({pricePerKg: 150});
  assert.equal(last(loss).step, 'cost');
  assert.equal(dealAt(last(loss))?.check.status, 'loss');
  assert.equal(flowReducer(loss, {type: 'makeQuote'}), loss);
  const safe = flowReducer(loss, {type: 'usePrice'});
  assert.deepEqual([last(safe).step, last(safe).note?.details.pricePerKg], ['cost', 165]);
  assert.equal(last(flowReducer(safe, {type: 'makeQuote'})).step, 'quote');
});

test('₹160 is not a loss, but there is no quote yet', () => {
  const low = withCosts({pricePerKg: 160});
  assert.equal(dealAt(last(low))?.check.status, 'low');
  assert.equal(flowReducer(low, {type: 'makeQuote'}), low);
});

test('the same price is safe with lower costs and a loss with higher ones', () => {
  assert.equal(dealAt(last(withCosts({pricePerKg: 180}, 100, 10)))?.check.status, 'safe');
  assert.equal(dealAt(last(withCosts({pricePerKg: 180}, 170, 20)))?.check.status, 'loss');
});

test('when no buyer pays a safe price, the page says so and only offers to change the costs', () => {
  const flow = withCosts({pricePerKg: 180}, 200, 15); // safe is ₹225, and the most is ₹190
  assert.equal(betterPrice(last(flow)), undefined);
  assert.deepEqual(mainEvent(flow), {type: 'changeCosts'});
  assert.equal(then(flow, {type: 'usePrice'}), flow);
  assert.match(words.cost.say(dealAt(last(flow))!).en, /No buyer pays ₹225/);
});

test('when her buyer does not pay the safe price, she sees the buyers who do', () => {
  const flow = then(
    play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 150})),
    {type: 'confirm'}, {type: 'showBuyers'}, {type: 'choose', buyer: 'canteen'}, ...answer(140), ...answer(15), {type: 'confirm'},
  );
  const next = flowReducer(flow, {type: 'usePrice'}); // the canteen pays ₹160 for lemon pickle
  assert.equal(last(next).step, 'buyers');
  assert.ok(saleAt(last(next))!.matches.every(({paysUpTo}) => paysUpTo >= 165));
  // Another buyer can cost more to reach, so her costs are read back again
  assert.equal(last(then(next, {type: 'choose', buyer: 'hotel'})).step, 'costs');
});

test('a price that nobody pays offers the most that a buyer pays', () => {
  const flow = goOn(tell({pricePerKg: 300}), 2);
  assert.deepEqual(mainEvent(flow), {type: 'usePrice'});
  assert.equal(last(flowReducer(flow, {type: 'usePrice'})).note?.details.pricePerKg, 190);
});

test('the words of the quote stay with its cost check, and a new price needs new words', () => {
  const text = {en: 'English words', hi: 'Hindi words'};
  const open = then(withCosts({}), {type: 'makeQuote', text});
  assert.deepEqual([last(open).step, last(open).quoteText], ['quote', text]);
  const closed = then(open, {type: 'back'});
  assert.deepEqual([last(closed).step, last(closed).quoteText], ['cost', text]);
  const asked = then(closed, {type: 'changeCosts'}, ...answer(120), ...answer(20), {type: 'confirm'});
  assert.deepEqual([last(asked).step, last(asked).quoteText], ['cost', undefined]);
});

/** She has a quote, and then a buyer offers less */
const offered = (perKg: number) => then(withCosts({}), {type: 'makeQuote'}, {type: 'send'}, {type: 'lowerPrice'}, ...answer(perKg));

test('the page works out the answer to the offer that she says', () => {
  const suggest = (flow: Flow) => dealAt(last(flow))?.counter?.suggest;
  assert.equal(suggest(offered(150)), 175);
  assert.equal(suggest(offered(170)), 175);
  assert.equal(suggest(offered(176)), 180);
  assert.equal(suggest(offered(185)), 185);
  const again = then(offered(150), {type: 'another'});
  assert.deepEqual([last(again).step, last(again).asked, last(again).offered], ['ask', 'offer', undefined]);
  assert.equal(suggest(then(again, ...answer(172))), 180);
});

test('the counter-offer she accepts becomes her price', () => {
  const flow = then(offered(150), {type: 'offer'});
  assert.deepEqual([last(flow).step, last(flow).note?.details.pricePerKg], ['done', 175]);
});

test('"no" to the question about an offer goes on, also while the microphone is on', () => {
  const asked = then(withCosts({}), {type: 'makeQuote'}, {type: 'send'}, {type: 'lowerPrice'});
  assert.equal(last(then(asked, {type: 'notNow'})).step, 'done');
  const listening = then(asked, {type: 'listen'});
  assert.deepEqual(findCommand(last(listening), 'नहीं'), {type: 'notNow'});
  assert.equal(last(then(listening, {type: 'notNow'})).step, 'done');
  assert.equal(findCommand(last(then(goOn(tell({}), 20), {type: 'listen'})), 'नहीं'), undefined);
});

test('"first" is the first card she sees, and "hostel" is clear only when one hostel is shown', () => {
  const lemons = goOn(play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165})), 2);
  const say = (flow: Flow, said: string) => findCommand(last(flow), said, mainEvent(flow));
  assert.deepEqual(say(lemons, 'पहला वाला'), {type: 'choose', buyer: 'women'});
  assert.deepEqual(say(lemons, 'हॉस्टल'), {type: 'choose', buyer: 'women'});
  assert.deepEqual(say(lemons, 'सबसे पास वाला'), {type: 'choose', buyer: 'store'});
  assert.equal(say(lemons, 'कैंटीन'), undefined); // it isn't on the screen
  const cheap = goOn(play({type: 'listen'}, heard({...sampleDetails, pricePerKg: 165, kgPerWeek: 8})), 2);
  const shown = saleAt(last(cheap))!.matches.map(({id}) => id);
  if (shown.includes('hostel') && shown.includes('women')) assert.equal(say(cheap, 'हॉस्टल'), undefined);
});

test('the voice choices know the costs and the offer', () => {
  const say = (flow: Flow, said: string) => findCommand(last(flow), said, mainEvent(flow));
  const both = then(goOn(tell({}), 20), ...answer(120), ...answer(20));
  assert.deepEqual(say(both, 'हाँ, सही है'), {type: 'confirm'});
  assert.deepEqual(say(both, 'नहीं, गलत है'), {type: 'changeCosts'});
  const cost = withCosts({});
  assert.deepEqual(say(cost, 'कोटेशन बनाइए'), {type: 'makeQuote'});
  assert.deepEqual(say(cost, 'खर्च बदलिए'), {type: 'changeCosts'});
  assert.equal(say(cost, 'खर्च'), undefined);
  const counter = offered(150);
  assert.deepEqual(say(counter, '175 दे दो'), {type: 'offer'});
  assert.deepEqual(say(counter, 'खरीदार का दाम बदलिए'), {type: 'another'});
  assert.deepEqual(say(counter, 'नहीं'), {type: 'noThanks'});
  // "Yes" to a price that no buyer pays is not clear
  assert.equal(say(withCosts({}, 200, 15), 'हाँ'), undefined);
});

test('asking for a quote at a loss repeats the warning', () => {
  const loss = withCosts({pricePerKg: 150});
  assert.deepEqual(findCommand(last(loss), 'कोटेशन बनाइए', mainEvent(loss)), {type: 'play'});
  assert.deepEqual(findCommand(last(loss), 'हाँ', mainEvent(loss)), {type: 'usePrice'});
});

test('no screen ever says undefined, NaN or a minus sign, whatever she sells and whatever it costs', () => {
  for (const asked of MONEY_QUESTIONS) {
    for (const costs of [undefined, {}, {makePerKg: 140.5}]) {
      const text = JSON.stringify([words.ask.say(asked, false, costs), words.ask.say(asked, true, costs)]);
      assert.equal(/undefined|NaN|\[object/.test(text), false, text);
    }
  }
  const allCosts = [{makePerKg: 140, deliverPerKg: 15}, {makePerKg: 0.5, deliverPerKg: 0}, {makePerKg: 900, deliverPerKg: 33.33}];
  for (const kind of KINDS) {
    for (const pricePerKg of [1, 90, 155, 160, 168, 180, 300, 455, 2500]) {
      for (const kgPerWeek of [0.5, 9, 20, 59, 200]) {
        for (const costs of allCosts) {
          const details = {product: {...sampleDetails.product, kind}, kgPerWeek, pricePerKg};
          const {matches} = findSale(details);
          const sale = findSale(details, matches[0]?.id);
          for (const asks of [1, pricePerKg - 0.5, pricePerKg, pricePerKg + 20]) {
            const deal = makeDeal(sale, costs, asks);
            const {group, check} = deal;
            const counter = deal.counter!;
            const lines = [
              words.readback.say(details), words.buyers.none(sale), words.buyers.none(sale, check), words.costs.say(costs),
              words.cost.say(deal), words.cost.result(check.profitPerKg), words.quote.say(words.quote.message(deal, words.quote.standard(details.product))), words.quote.forBuyer(deal),
              // Only a safe price shows the profit for a week, and only after it a buyer can offer less
              ...(check.status === 'safe'
                ? [words.cost.perWeek(deal), words.counter.say(counter), words.counter.why(check), words.counter.asks(counter),
                   words.counter.offered(counter), words.counter.suggest(counter), words.counter.offer(counter)]
                : []),
              ...(matches.length > 0 ? [words.buyers.say(matches), words.buyers.which(matches), words.buyers.show(matches.length)] : []),
              ...(group ? [words.group.wants(group), words.group.why(group), words.group.share(group), words.group.total(group)] : []),
            ];
            const text = JSON.stringify(lines);
            const isBad = /undefined|NaN|Infinity|\[object|₹-/.test(text);
            assert.equal(isBad, false, `${kind} ${kgPerWeek} kg at ₹${pricePerKg}, offer ₹${asks}: ${text}`);
          }
        }
      }
    }
  }
});
