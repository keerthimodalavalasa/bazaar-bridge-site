// The sums from the team's plan, now with her own time, and the edges around them.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makers} from '../src/data/makers.ts';
import {buyers} from '../src/data/story.ts';
import {findBuyers, findGroup, findSale, makeDeal, sampleOffer} from '../src/logic/deal.ts';
import {GOODS, KINDS, unitOf, type Details, type Product} from '../src/logic/note.ts';
import {checkPrice, counterOffer, rulerFor, timeCost, withoutTime, type Costs} from '../src/logic/price.ts';

/** ₹100 for what goes in, 40 minutes at ₹60 an hour and ₹10 to carry it: ₹150 in all */
const costs: Costs = {make: 100, minutes: 40, rate: 60, deliver: 10};
const product: Product = {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle'};
const mango = (price: number, perWeek = 20): Details => ({product, price, perWeek});
const lemon: Details = {product: {hi: 'नींबू का अचार', en: 'Lemon pickle', kind: 'lemon_pickle'}, perWeek: 10, price: 165};
const maker = (id: string) => makers.find((one) => one.id === id)!;
const dealOf = (id: string, price?: number) => {
  const {note, costs: hers} = maker(id);
  const details = note.details as Details;
  return makeDeal(findSale({...details, price: price ?? details.price}), hers);
};

test('her own time is a cost', () => {
  assert.equal(timeCost({minutes: 105, rate: 60}), 105);
  assert.equal(timeCost({minutes: 50, rate: 75}), 62.5);
  assert.deepEqual(checkPrice(150, costs), {time: 40, cost: 150, profit: 0, lowestSafe: 170, status: 'low'});
});

test('the landing page: 100 cups for ₹200 lose ₹30, and ₹260 earns ₹30', () => {
  const loss = dealOf('cups');
  assert.deepEqual([loss.check.cost, loss.check.profit, loss.check.status, loss.check.lowestSafe], [230, -30, 'loss', 260]);
  assert.equal(loss.profitPerWeek, -180); // 600 cups are 6 hundreds
  const safe = dealOf('cups', 260);
  assert.deepEqual([safe.check.profit, safe.check.status, safe.profitPerWeek, safe.timePerWeek], [30, 'safe', 180, 630]);
});

test('without her time, the cup maker has ₹75 left, and that is ₹43 for an hour of work', () => {
  const cups = makers[0].costs;
  assert.deepEqual(withoutTime(200, cups), {left: 75, perHour: 43});
  assert.deepEqual(withoutTime(260, cups), {left: 135, perHour: 77});
  assert.deepEqual(withoutTime(125, cups), {left: 0, perHour: 0});
  assert.equal(withoutTime(200, {...cups, minutes: 0}), undefined);
});

test('the six makers show every result: a loss, too little, and fine', () => {
  const results = makers.map(({id}) => [id, dealOf(id).check.status, dealOf(id).check.profit, dealOf(id).check.lowestSafe]);
  assert.deepEqual(results, [
    ['cups', 'loss', -30, 260], ['plates', 'safe', 25, 140], ['dupattas', 'low', 20, 335],
    ['garlands', 'safe', 5, 28], ['mushrooms', 'safe', 36, 140], ['incense', 'loss', -18, 155],
  ]);
});

test('every maker finds a buyer at her safe price, except the incense maker, whose buyers pay less than her cost', () => {
  for (const {id} of makers) {
    const first = dealOf(id);
    const {matches, most, check} = dealOf(id, Math.max(first.check.lowestSafe, first.details.price));
    if (id === 'incense') assert.ok(matches.length === 0 && most < check.cost, id);
    else assert.ok(matches.length >= 2, id);
  }
});

test('a safe price leaves her at least ₹10 of every ₹100, and one step lower does not', () => {
  for (let make = 1; make < 900; make += 13) {
    for (const minutes of [0, 7, 45, 200]) {
      const {lowestSafe, cost} = checkPrice(1, {make, minutes, rate: 60, deliver: 3});
      assert.ok(lowestSafe - cost >= lowestSafe * 0.1 - 1e-9, `${cost}: ${lowestSafe}`);
      const lower = lowestSafe - (lowestSafe >= 105 ? 5 : 1);
      assert.ok(lower - cost < lower * 0.1, `${cost}: ${lowestSafe} could be ${lower}`);
    }
  }
});

test('paise add up without small errors', () => {
  assert.equal(checkPrice(0.3, {make: 0.1, minutes: 0, rate: 60, deliver: 0.1}).profit, 0.1);
});

test('mango pickle, 20 kg, ₹180: the canteen is first, and she earns ₹30 a kilo and ₹600 in all', () => {
  const matches = findBuyers(mango(180));
  assert.deepEqual(matches.map(({id}) => id), ['canteen', 'hostel', 'hotel']);
  const deal = makeDeal(findSale(mango(180), matches[0].id), costs);
  assert.deepEqual([deal.check.status, deal.check.profit, deal.amount, deal.profitPerWeek], ['safe', 30, 20, 600]);
});

test('a buyer offers ₹150 on ₹180: answer with ₹175', () => {
  assert.equal(counterOffer(150, 180, costs), 175);
  const {counter} = makeDeal(findSale(mango(180), 'canteen'), costs, 150);
  assert.deepEqual([counter?.asks, counter?.atAsked.profit, counter?.suggest, counter?.atSuggested.profit], [150, 0, 175, 25]);
  assert.equal(sampleOffer(180), 150);
  assert.equal(sampleOffer(30), 25);
});

test('a buyer who offers her price or more gets a yes, not a lower price', () => {
  assert.equal(counterOffer(180, 180, costs), 180);
  assert.equal(counterOffer(185, 180, costs), 185);
});

test('without an offer there is no counter-offer', () => {
  assert.equal(makeDeal(findSale(mango(180), 'canteen'), costs).counter, undefined);
});

test('the counter-offer is always safe, and never below the offer or above a safe price of hers', () => {
  for (let price = 100; price <= 400; price += 7) {
    for (let asks = 50; asks < price; asks += 9) {
      const suggest = counterOffer(asks, price, costs);
      assert.ok(suggest >= 170 && suggest >= asks, `${asks} on ${price} gave ${suggest}`);
      if (price >= 170) assert.ok(suggest <= price, `${asks} on ${price} gave ${suggest}`);
    }
  }
});

test('the ruler always holds her price and the safe one, and a maker can stop exactly on both', () => {
  for (const {note, costs: hers} of makers) {
    for (const price of [note.details.price!, 1, 40, 99, 100, 777]) {
      const {min, max, step} = rulerFor(price, hers);
      const {lowestSafe} = checkPrice(price, hers);
      assert.ok(min >= step && min <= price + step && price <= max && lowestSafe <= max, `${price}: ${min} to ${max}`);
      if (price === note.details.price) assert.deepEqual([(lowestSafe - min) % step, (price - min) % step], [0, 0]);
    }
  }
});

test('60 kg at ₹175 is split into 20, 25 and 15, for ₹10,500 in all, and her part earns ₹500', () => {
  const group = findGroup(mango(180), costs);
  assert.deepEqual(group?.split, [{id: 1, amount: 20}, {id: 2, amount: 25}, {id: 3, amount: 15}]);
  assert.deepEqual([group?.total, group?.profit, group?.earns, group?.missing], [10_500, 25, 500, 0]);
});

test('1,500 cups are counted in hundreds', () => {
  const {group} = dealOf('cups', 260);
  assert.deepEqual([group?.split.map(({amount}) => amount), group?.total, group?.profit, group?.earns], [[600, 500, 400], 3975, 35, 210]);
});

test('a group that is too small says how much is missing', () => {
  const group = findGroup(lemon, costs);
  assert.deepEqual([group?.split.map(({amount}) => amount), group?.missing, group?.total], [[10, 25, 20], 5, 55 * 170]);
});

test('no group order when its price is not safe for her, or when she can fill it alone', () => {
  assert.equal(findGroup(mango(180), {...costs, make: 130}), undefined);
  assert.equal(findGroup(mango(180, 60), costs), undefined);
});

test('she never sells more than she makes, or more than the buyer needs', () => {
  assert.equal(findSale(mango(180, 12), 'canteen').amount, 12);
  assert.equal(findSale(mango(180, 50), 'canteen').amount, 20);
});

test('a price that nobody pays gives the most a buyer pays', () => {
  const {matches, most} = findSale(mango(300));
  assert.deepEqual([matches.length, most], [0, 190]);
});

test('every kind has two or more sample buyers, except "other"', () => {
  for (const kind of [...KINDS, ...GOODS]) {
    const count = buyers.filter(({paysUpTo}) => paysUpTo[kind] !== undefined).length;
    assert.ok(kind === 'other' ? count === 0 : count >= 2, `${kind}: ${count}`);
  }
  assert.equal(findSale({...mango(100), product: {hi: 'शहद', en: 'Honey', kind: 'other'}}).most, 0);
});

test('every maker has her own goods and colour, and sample costs', () => {
  assert.equal(new Set(makers.map(({ground}) => ground)).size, makers.length);
  assert.deepEqual(makers.map(({note}) => note.details.product!.kind), [...GOODS]);
  assert.ok(makers.every(({costs: hers, note}) => hers.isSample && note.isSample && unitOf(note.details.product!)));
});
