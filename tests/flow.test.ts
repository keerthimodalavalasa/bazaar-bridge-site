import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findCommand} from '../src/commands.ts';
import {makerOf, makers} from '../src/data/makers.ts';
import type {BuyerId} from '../src/data/story.ts';
import {words, type Line} from '../src/data/words.ts';
import {endOf} from '../src/ending.ts';
import {betterPrice, dealAt, earnsWith, firstFlow, flowReducer, mainEvent, type Flow, type FlowEvent} from '../src/flow.ts';
import {ASKED, type AmountQuestion} from '../src/logic/amount.ts';
import {findSale, makeDeal} from '../src/logic/deal.ts';
import {KINDS, QUESTIONS, type Details, type Product} from '../src/logic/note.ts';
import type {Costs} from '../src/logic/price.ts';

const product: Product = {hi: 'नींबू का अचार', en: 'Lemon pickle', kind: 'lemon_pickle'};
const mango: Details = {product: {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle'}, perWeek: 20, price: 180};
const heard = (details: Partial<Details>, said = 'note'): FlowEvent => ({type: 'heard', note: {said, details}});
const then = (flow: Flow, ...events: FlowEvent[]) => events.reduce<Flow>(flowReducer, flow);
const play = (...events: FlowEvent[]) => then(firstFlow, ...events);
const last = (flow: Flow) => flow.moments[flow.moments.length - 1];
const steps = (flow: Flow) => flow.moments.map(({step}) => step).join(' ');
const text = {en: 'English words', hi: 'Hindi words'};

/** She speaks an answer. Without an amount it wasn't clear. */
const answer = (amount?: number, said = 'answer'): FlowEvent[] => [{type: 'listen'}, {type: 'heard', note: {said, details: {}, amount}}];
/** Goes on with the main button, and waits for the words of the quote. It stops at a question or at the end. */
function goOn(flow: Flow, count: number): Flow {
  for (let i = 0; i < count; i += 1) {
    if (last(flow).step === 'quote' && !last(flow).quoteText) flow = then(flow, {type: 'written', text});
    const event = mainEvent(flow);
    if (!event) break;
    flow = flowReducer(flow, event);
  }
  return flow;
}
const tell = (details: Partial<Details> = {}) => play({type: 'listen'}, heard({...mango, ...details}));
/** Her note and her own costs, up to what she earns: ₹100, 40 minutes at ₹60 and ₹10 are ₹150 */
const withCosts = (details: Partial<Details> = {}, make = 100, minutes = 40, deliver = 10) =>
  then(tell(details), {type: 'confirm'}, ...answer(make), ...answer(minutes), ...answer(deliver), {type: 'confirm'});

test('a missing price gets one question, and the answer completes the note', () => {
  const asked = play({type: 'listen'}, heard({product, perWeek: 10}));
  assert.equal(last(asked).step, 'unclear');
  const done = then(asked, {type: 'listen'}, heard({price: 165}, '165'));
  assert.equal(last(done).step, 'readback');
  assert.deepEqual(last(done).note?.details, {product, perWeek: 10, price: 165});
});

test('saying it again after the read-back starts with nothing', () => {
  const flow = play({type: 'listen'}, heard({product, perWeek: 10, price: 165}), {type: 'listen'}, heard({price: 200}));
  assert.equal(last(flow).step, 'unclear');
  assert.deepEqual(last(flow).note?.details, {price: 200});
});

test('cancel goes back to the question with the details kept', () => {
  const flow = play({type: 'listen'}, heard({product}), {type: 'listen'}, {type: 'back'});
  assert.equal(last(flow).step, 'unclear');
  assert.deepEqual(last(flow).note?.details, {product});
});

test('a late answer does nothing after she has cancelled', () => {
  assert.equal(last(play({type: 'listen'}, {type: 'back'}, heard({product}))).step, 'start');
});

test('the cup maker goes through every screen once: a loss first, then the safe price, and only that gets a quote', () => {
  const loss = goOn(play({type: 'playSample', maker: 'cups'}), 3);
  assert.equal(steps(loss), 'start readback costs cost');
  assert.deepEqual([dealAt(last(loss))?.check.status, mainEvent(loss)], ['loss', {type: 'usePrice'}]);
  const safe = goOn(loss, 1);
  assert.deepEqual([last(safe).step, last(safe).note?.details.price, mainEvent(safe)], ['cost', 260, {type: 'showBuyers'}]);
  const asked = goOn(safe, 20);
  assert.equal(steps(asked), 'start readback costs cost cost buyers done ask');
  const end = goOn(then(asked, {type: 'answer', amount: 215}), 20);
  assert.equal(steps(end), 'start readback costs cost cost buyers done ask counter done group done');
  assert.equal(mainEvent(end), undefined);
});

test('every maker gets to the end, or to an honest no', () => {
  for (const {id} of makers) {
    const flow = goOn(play({type: 'playSample', maker: id}), 7);
    if (id === 'incense') {
      assert.ok(!flow.moments.some(({step}) => step === 'buyers' || step === 'done'), steps(flow));
      const no = goOn(play({type: 'playSample', maker: id}), 4);
      assert.deepEqual([betterPrice(last(no)), mainEvent(no)], [undefined, {type: 'changeCosts'}]);
      assert.match(words.cost.say(dealAt(last(no))!).en, /No buyer pays even your cost, ₹138/);
      assert.equal(then(no, {type: 'showBuyers'}), no);
    } else assert.ok(flow.moments.some(({step}) => step === 'done'), `${id}: ${steps(flow)}`);
  }
});

test('after her own note she is asked for what goes in, her time and carrying, and sees no profit before she confirms', () => {
  const make = then(tell(), {type: 'confirm'});
  assert.deepEqual([last(make).step, last(make).asked, dealAt(last(make))], ['ask', 'make', undefined]);
  const time = then(make, ...answer(120));
  assert.deepEqual([last(time).asked, last(time).costs, dealAt(last(time))], ['time', {make: 120}, undefined]);
  const deliver = then(time, ...answer(30));
  assert.deepEqual([last(deliver).asked, last(deliver).costs, dealAt(last(deliver))], ['deliver', {make: 120, minutes: 30, rate: 60}, undefined]);
  const all = then(deliver, ...answer(5));
  assert.deepEqual([last(all).step, last(all).costs], ['costs', {make: 120, minutes: 30, rate: 60, deliver: 5}]);
  const cost = then(all, {type: 'confirm'});
  assert.deepEqual([last(cost).step, dealAt(last(cost))?.check.profit], ['cost', 25]);
});

test('an answer without a clear amount brings the same question again, and keeps the rest', () => {
  const now = last(then(tell(), {type: 'confirm'}, ...answer(120), ...answer(undefined, 'पता नहीं')));
  assert.deepEqual([now.step, now.asked, now.isUnclear, now.said, now.costs], ['ask', 'time', true, 'पता नहीं', {make: 120}]);
});

test('cancel while she answers goes back to the question', () => {
  const flow = then(tell(), {type: 'confirm'}, ...answer(120), {type: 'listen'}, {type: 'back'});
  assert.deepEqual([last(flow).step, last(flow).asked, last(flow).costs], ['ask', 'time', {make: 120}]);
});

test('a buyer who collects it costs nothing', () => {
  const flow = then(tell(), {type: 'confirm'}, ...answer(120), ...answer(30), {type: 'answer', amount: 0});
  assert.deepEqual([last(flow).step, last(flow).costs?.deliver], ['costs', 0]);
});

test('she can change each number where she sees it, and never below zero or past the limit', () => {
  const read = then(tell(), {type: 'set', field: 'perWeek', value: 30}, {type: 'set', field: 'price', value: 185});
  assert.deepEqual([read.moments.length, last(read).note?.details.perWeek, last(read).note?.details.price], [2, 30, 185]);
  assert.equal(last(then(read, {type: 'set', field: 'price', value: -5})).note?.details.price, 1);
  assert.equal(then(read, {type: 'set', field: 'make', value: 5}), read); // her costs are not on this page
  const cost = withCosts();
  assert.equal(dealAt(last(then(cost, {type: 'set', field: 'price', value: 200})))?.check.profit, 50);
  const costs = then(cost, {type: 'changeCosts'});
  assert.deepEqual([last(costs).step, last(costs).costs], ['costs', {make: 100, minutes: 40, rate: 60, deliver: 10}]);
  assert.equal(dealAt(last(then(costs, {type: 'set', field: 'rate', value: 90})))?.check.cost, 170);
  assert.equal(then(costs, {type: 'set', field: 'make', value: NaN}), costs);
});

test('"tell me again" asks for all her costs again', () => {
  const asked = then(withCosts(), {type: 'changeCosts'}, {type: 'changeCosts'});
  assert.deepEqual([last(asked).step, last(asked).asked, last(asked).costs], ['ask', 'make', undefined]);
});

test('her costs can not be skipped with "not now"', () => {
  const make = then(tell(), {type: 'confirm'});
  assert.equal(then(make, {type: 'notNow'}), make);
  assert.equal(last(then(make, {type: 'listen'}, {type: 'notNow'})).step, 'listening');
});

test('a new note for the same product keeps her costs, and reads them back. Another product asks again', () => {
  const same = then(withCosts(), {type: 'listen'}, heard({...mango, price: 185}), {type: 'confirm'});
  assert.deepEqual([last(same).step, last(same).costs], ['costs', {make: 100, minutes: 40, rate: 60, deliver: 10}]);
  const other = then(withCosts(), {type: 'listen'}, heard({product, perWeek: 10, price: 165}), {type: 'confirm'});
  assert.deepEqual([last(other).step, last(other).asked, last(other).costs], ['ask', 'make', undefined]);
});

test('the sample costs never become her costs', () => {
  const sample = goOn(play({type: 'playSample', maker: 'mushrooms'}), 3);
  const hers = then(sample, {type: 'listen'}, heard(makers.find(({id}) => id === 'mushrooms')!.note.details), {type: 'confirm'});
  assert.deepEqual([last(hers).step, last(hers).asked], ['ask', 'make']);
  assert.equal(makerOf(last(hers).note), undefined);
});

test('a price that is not safe never gets a buyer or a quote', () => {
  for (const price of [140, 160]) {
    const flow = withCosts({price});
    assert.equal(then(flow, {type: 'showBuyers'}), flow);
    assert.equal(betterPrice(last(flow)), 170);
    const safe = then(flow, {type: 'usePrice'});
    assert.deepEqual([last(safe).step, last(safe).note?.details.price], ['cost', 170]);
    assert.equal(last(then(safe, {type: 'showBuyers'})).step, 'buyers');
  }
});

test('the same price is safe with lower costs and a loss with higher ones', () => {
  assert.equal(dealAt(last(withCosts({}, 80, 20)))?.check.status, 'safe');
  assert.equal(dealAt(last(withCosts({}, 150, 60)))?.check.status, 'loss');
});

test('a price that nobody pays offers the most that a buyer pays', () => {
  const flow = withCosts({price: 300});
  assert.deepEqual(mainEvent(flow), {type: 'usePrice'});
  assert.equal(last(then(flow, {type: 'usePrice'})).note?.details.price, 190);
});

test('when no buyer pays a safe price, the page says so and only offers to change the costs', () => {
  const flow = then(withCosts({}, 130), {type: 'usePrice'}); // ₹180 in all, safe is ₹200, and the most is ₹190
  assert.deepEqual([betterPrice(last(flow)), mainEvent(flow)], [undefined, {type: 'changeCosts'}]);
  assert.match(words.cost.say(dealAt(last(flow))!).en, /No buyer pays ₹200 now. The most is ₹190/);
});

test('the quote goes out only when its words are there, and the buyer she chose stays', () => {
  const open = then(withCosts(), {type: 'showBuyers'}, {type: 'choose', buyer: 'hotel'});
  assert.deepEqual([last(open).step, last(open).buyer, mainEvent(open)], ['quote', 'hotel', undefined]);
  assert.equal(then(open, {type: 'send'}), open);
  assert.equal(last(then(open, {type: 'back'})).step, 'buyers');
  const sent = then(open, {type: 'written', text}, {type: 'send'});
  assert.deepEqual([last(sent).step, dealAt(last(sent))?.amount, dealAt(last(sent))?.profitPerWeek], ['done', 10, 300]);
  assert.equal(earnsWith(dealAt(last(open))!, 'canteen'), 600);
});

test('words that come after she went back are not used', () => {
  const back = then(withCosts(), {type: 'showBuyers'}, {type: 'choose', buyer: 'hotel'}, {type: 'back'});
  assert.equal(then(back, {type: 'written', text}), back);
});

/** She has a quote, and then a buyer offers less */
const sent = then(withCosts(), {type: 'showBuyers'}, {type: 'choose', buyer: 'canteen'}, {type: 'written', text}, {type: 'send'});
const offered = (amount: number) => then(sent, {type: 'lowerPrice'}, ...answer(amount));

test('the page works out the answer to the offer that she says', () => {
  const suggest = (flow: Flow) => dealAt(last(flow))?.counter?.suggest;
  assert.equal(suggest(offered(150)), 175);
  assert.equal(suggest(offered(176)), 180);
  assert.equal(suggest(offered(185)), 185);
  assert.equal(suggest(then(offered(150), {type: 'set', field: 'offered', value: 178})), 180);
  const again = then(offered(150), {type: 'another'});
  assert.deepEqual([last(again).step, last(again).asked, last(again).offered], ['ask', 'offer', undefined]);
});

const ending = (flow: Flow) => {
  const {line, deal} = endOf(last(flow), flow.moments.at(-2));
  return [line.en, deal?.profitPerWeek];
};
test('each ending says what happened, and shows money only when there is some', () => {
  assert.deepEqual(ending(sent), ['Your quote is ready.', 600]);
  const yes = then(offered(150), {type: 'offer'});
  assert.deepEqual([last(yes).note?.details.price, ...ending(yes)], [175, 'You said ₹175.', 500]);
  assert.deepEqual(ending(then(offered(140), {type: 'noThanks'})), ['You said no. That is better than a loss.', undefined]);
  assert.deepEqual(ending(then(offered(172), {type: 'noThanks'})), ['You said no.', undefined]);
  assert.deepEqual(ending(then(sent, {type: 'biggerOrder'}, {type: 'join'})), ['You are in. This order earns you ₹500.', undefined]);
  assert.deepEqual(ending(then(sent, {type: 'biggerOrder'}, {type: 'notNow'})), ['Your quote is ready.', 600]);
});

test('"no" to the question about an offer goes on, also while the microphone is on', () => {
  const asked = then(sent, {type: 'lowerPrice'});
  assert.equal(last(then(asked, {type: 'notNow'})).step, 'done');
  const listening = then(asked, {type: 'listen'});
  assert.deepEqual(findCommand(last(listening), 'नहीं'), {type: 'notNow'});
  assert.equal(last(then(listening, {type: 'notNow'})).step, 'done');
  assert.equal(findCommand(last(then(tell(), {type: 'confirm'}, {type: 'listen'})), 'नहीं'), undefined);
});

const say = (flow: Flow, said: string) => findCommand(last(flow), said, mainEvent(flow));
test('"first" is the first card she sees, and "hostel" is clear only when one hostel is shown', () => {
  const lemons = then(withCosts({product, perWeek: 10, price: 165}, 90), {type: 'showBuyers'});
  assert.deepEqual(say(lemons, 'पहला वाला'), {type: 'choose', buyer: 'women'});
  assert.deepEqual(say(lemons, 'हॉस्टल'), {type: 'choose', buyer: 'women'});
  assert.deepEqual(say(lemons, 'सबसे पास वाला'), {type: 'choose', buyer: 'store'});
  assert.equal(say(lemons, 'कैंटीन'), undefined); // it isn't on the screen
  assert.deepEqual(say(lemons, 'दाम बदलिए'), {type: 'changePrice'});
  const both = then(withCosts({price: 170, perWeek: 8}, 90), {type: 'showBuyers'});
  const shown = dealAt(last(both))!.matches.map(({id}) => id);
  if (shown.includes('hostel') && shown.includes('women')) assert.equal(say(both, 'हॉस्टल'), undefined);
});

test('she can name each buyer of each maker', () => {
  for (const [id, said, buyer] of [['cups', 'चाय की दुकान', 'tea'], ['plates', 'मंदिर की रसोई', 'kitchen'], ['garlands', 'मंदिर', 'temple'], ['dupattas', 'बुटीक', 'boutique']] as const) {
    let flow = goOn(play({type: 'playSample', maker: id}), 3);
    if (mainEvent(flow)?.type === 'usePrice') flow = goOn(flow, 1);
    assert.deepEqual(say(goOn(flow, 1), said), {type: 'choose', buyer}, id);
  }
});

test('the voice choices know the costs, the price and the offer', () => {
  const costs = then(withCosts(), {type: 'changeCosts'});
  assert.deepEqual(say(costs, 'हाँ, सही है'), {type: 'confirm'});
  assert.deepEqual(say(costs, 'नहीं, गलत है'), {type: 'changeCosts'});
  const cost = withCosts();
  assert.deepEqual(say(cost, 'खरीदार दिखाइए'), {type: 'showBuyers'});
  assert.deepEqual(say(cost, 'खर्च बदलिए'), {type: 'changeCosts'});
  assert.equal(say(cost, 'खर्च'), undefined);
  const counter = offered(150);
  assert.deepEqual(say(counter, '175 दे दो'), {type: 'offer'});
  assert.deepEqual(say(counter, 'दूसरा दाम'), {type: 'another'});
  assert.deepEqual(say(counter, 'नहीं'), {type: 'noThanks'});
  // "Yes" to a price that no buyer pays is not clear
  assert.equal(say(then(withCosts({}, 130), {type: 'usePrice'}), 'हाँ'), undefined);
});

test('asking for buyers at a loss repeats the warning, and "yes" takes the safe price', () => {
  const loss = withCosts({price: 140});
  assert.deepEqual(say(loss, 'खरीदार दिखाइए'), {type: 'play'});
  assert.deepEqual(say(loss, 'हाँ'), {type: 'usePrice'});
  assert.deepEqual(say(loss, '170 माँगूँगी'), {type: 'usePrice'});
});

/** Every line of the page for one deal */
function linesOf(details: Details, costs: Costs, asks: number): (Line | object)[] {
  const deal = makeDeal(findSale(details, findSale(details).matches[0]?.id), costs, asks);
  const {group, check, matches, counter} = deal;
  const {product: goods} = details;
  return [
    words.readback.say(details), words.readback.price(goods), words.costs.title(goods), words.costs.say(goods, costs, check),
    words.cost.say(deal), words.cost.result(deal), words.cost.advice(deal), words.cost.tryPrice(goods),
    words.cost.handPay(details.price, costs) ?? {}, {en: words.landing.handPay(details.price, costs) ?? ''},
    words.quote.say(words.quote.message(deal, words.quote.standard(goods))), words.quote.forBuyer(deal, makers[0]),
    ...(['make', 'time', 'deliver', 'offer'] satisfies AmountQuestion[]).flatMap((asked) => [
      words.ask.say(asked, goods, false, costs), words.ask.say(asked, goods, true), words.ask.say(asked, goods),
    ]),
    words.counter.say(goods, counter!), words.counter.asks(goods, counter!), words.counter.answer(counter!), words.counter.means(goods, counter!), words.counter.offer(counter!),
    // Only a safe price gets a quote, and only after it is there money for a week
    ...(check.status === 'safe' ? [words.done.earns(deal), words.done.time(deal)] : []),
    ...(matches.length > 0 ? [words.buyers.say(matches), words.buyers.which(matches), words.buyers.show(matches.length), words.buyers.needs(goods, matches[0])] : []),
    ...(group ? [words.group.wants(goods, group), words.group.why(goods, group), words.group.share(goods, group), words.group.total(group), words.done.joined(group)] : []),
  ];
}

test('no screen ever says undefined, NaN or a minus sign, whatever she sells and whatever it costs', () => {
  const allCosts: Costs[] = [
    {make: 100, minutes: 40, rate: 60, deliver: 10}, {make: 0.5, minutes: 0, rate: 0, deliver: 0}, {make: 900, minutes: 605, rate: 75, deliver: 33.33},
  ];
  const all: Product[] = [...KINDS.map((kind) => ({...mango.product, kind})), ...makers.map(({note}) => note.details.product!)];
  for (const goods of all) {
    for (const price of [1, 30, 155, 168, 180, 300, 2500]) {
      for (const perWeek of [0.5, 1, 20, 59, 600]) {
        for (const costs of allCosts) {
          for (const asks of [1, price - 0.5, price, price + 20]) {
            const lines = JSON.stringify(linesOf({product: goods, perWeek, price}, costs, asks));
            assert.equal(/undefined|NaN|Infinity|\[object|₹-|null/.test(lines), false, `${goods.en} ${perWeek} at ₹${price}, offer ₹${asks}: ${lines}`);
          }
        }
      }
    }
  }
});

test('a buyer\'s name has the right Hindi ending in a big order', () => {
  const wants = (buyer: BuyerId) => words.group.wants(product, {...dealAt(last(withCosts()))!.group!, buyer}).hi.split(' को ')[0];
  assert.deepEqual((['hotel', 'caterer', 'dhaba', 'tea', 'decorator'] as const).map(wants),
    ['छोटे होटल', 'शादी के कैटरर', 'हाईवे के ढाबे', 'स्टेशन की चाय दुकान', 'शादी की सजावट वाले']);
});

test('the landing page tells each maker\'s sum in plain rupees', () => {
  const cups = makers[0];
  const at = (price: number) => {
    const deal = makeDeal(findSale({...(cups.note.details as Details), price}), cups.costs);
    return [words.landing.sells(cups, price), words.landing.earns(deal.check), words.landing.week(deal)];
  };
  assert.deepEqual(at(200), ['Savitri sells 100 cups for ₹200.', 'She loses ₹30.', 'With 600 cups a week, she loses ₹180 every week.']);
  assert.deepEqual(at(260), ['Savitri sells 100 cups for ₹260.', 'She earns ₹30.', 'With 600 cups a week, she earns ₹180 every week, on top of pay for her hours.']);
  assert.equal(words.landing.handPay(200, cups.costs), 'Without counting her time, ₹75 is left: ₹43 an hour for her work.');
  assert.equal(words.landing.handPay(120, cups.costs), 'Even without counting her time, nothing is left.');
  assert.match(words.cost.handPay(200, cups.costs)!.hi, /₹75 बचते हैं.*₹43/);
  assert.deepEqual(at(230)[1], 'She earns nothing.');
  assert.deepEqual(at(245)[1], 'She keeps only ₹15.');
  assert.deepEqual(makers.map((maker) => words.landing.voices.result(maker)), [
    'She loses ₹30 on every 100 cups.', 'She earns ₹25 on every 100 plates.', 'She keeps only ₹20 on every dupatta.',
    'She earns ₹5 on every garland.', 'She earns ₹36 on every kg.', 'She loses ₹18 on every kg.',
  ]);
});

test('the server can be asked about every question', () => {
  assert.deepEqual([...ASKED].sort(), [...QUESTIONS, 'deliver', 'make', 'offer', 'time'].sort());
});
