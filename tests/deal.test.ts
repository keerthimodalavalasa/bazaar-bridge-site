// The table "Tests to pass before the video" from the team's plan, and the edges around it.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buyers, sampleDetails} from '../src/data/story.ts';
import {findBuyers, findGroup, findSale, makeDeal, sampleOffer} from '../src/logic/deal.ts';
import {KINDS, type Details} from '../src/logic/note.ts';
import {checkPrice, counterOffer} from '../src/logic/price.ts';

const costs = {makePerKg: 140, deliverPerKg: 15};
const mango = (pricePerKg: number, kgPerWeek = 20): Details => ({...sampleDetails, pricePerKg, kgPerWeek});
const lemon: Details = {product: {hi: 'नींबू का अचार', en: 'Lemon pickle', kind: 'lemon_pickle'}, kgPerWeek: 10, pricePerKg: 165};

test('mango pickle, 20 kg, ₹180: the canteen is first, she earns ₹25 a kilo and ₹500 in all', () => {
  const matches = findBuyers(mango(180));
  assert.deepEqual(matches.map(({id, reason}) => [id, reason]), [
    ['canteen', 'takesAll'], ['hostel', 'paysPrice'], ['hotel', 'paysMostFar'],
  ]);
  const deal = makeDeal(findSale(mango(180), matches[0].id), costs);
  assert.deepEqual([deal.check.status, deal.check.profitPerKg, deal.kg, deal.profitPerWeek], ['safe', 25, 20, 500]);
});

test('lemon pickle, 10 kg, ₹165: the working women hostel is first, she earns ₹30 a kilo and ₹300 in all', () => {
  const lemonCosts = {makePerKg: 120, deliverPerKg: 15};
  assert.equal(findBuyers(lemon)[0].id, 'women');
  const deal = makeDeal(findSale(lemon, 'women'), lemonCosts);
  assert.deepEqual([deal.check.profitPerKg, deal.profitPerWeek], [30, 300]);
});

test('₹150 loses ₹5 a kilo, and ₹160 is not a loss but below her safe price of ₹165', () => {
  assert.deepEqual(checkPrice(150, costs), {costPerKg: 155, profitPerKg: -5, lowestSafe: 165, status: 'loss'});
  assert.deepEqual(checkPrice(160, costs), {costPerKg: 155, profitPerKg: 5, lowestSafe: 165, status: 'low'});
  assert.equal(checkPrice(155, costs).status, 'low');
  assert.equal(checkPrice(165, costs).status, 'safe');
});

test('paise add up without small errors', () => {
  assert.equal(checkPrice(0.3, {makePerKg: 0.1, deliverPerKg: 0.1}).profitPerKg, 0.1);
});

test('a buyer offers ₹150 on ₹180: answer with ₹175', () => {
  assert.equal(counterOffer(150, 180, costs), 175);
  const {counter} = makeDeal(findSale(mango(180), 'canteen'), costs, 150);
  assert.deepEqual([counter?.asks, counter?.atAsked.profitPerKg, counter?.suggest, counter?.profitAtSuggested], [150, -5, 175, 20]);
  assert.equal(sampleOffer(180), 150);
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
      assert.ok(suggest >= 165 && suggest >= asks, `${asks} on ${price} gave ${suggest}`);
      if (price >= 165) assert.ok(suggest <= price, `${asks} on ${price} gave ${suggest}`);
    }
  }
});

test('60 kg at ₹175 is split into 20, 25 and 15, for ₹10,500 in all, and she earns ₹20 a kilo', () => {
  const group = findGroup(mango(180), costs);
  assert.deepEqual(group?.split.map(({kg}) => kg), [20, 25, 15]);
  assert.deepEqual([group?.total, group?.profitPerKg, group?.missingKg], [10_500, 20, 0]);
});

test('a group that is too small says how much is missing', () => {
  const group = findGroup(lemon, costs);
  assert.deepEqual([group?.split.map(({kg}) => kg), group?.missingKg, group?.total], [[10, 25, 20], 5, 55 * 170]);
});

test('no group order when its price is not safe for her, or when she can fill it alone', () => {
  assert.equal(findGroup(mango(180), {makePerKg: 160, deliverPerKg: 10}), undefined);
  assert.equal(findGroup(mango(180, 60), costs), undefined);
});

test('she never sells more than she makes, or more than the buyer needs', () => {
  assert.equal(findSale(mango(180, 12), 'canteen').kg, 12);
  assert.equal(findSale(mango(180, 50), 'canteen').kg, 20);
});

test('a price that nobody pays gives the most a buyer pays', () => {
  const {matches, most} = findSale(mango(300));
  assert.deepEqual([matches.length, most], [0, 190]);
});

test('every kind has two or more sample buyers, except "other"', () => {
  for (const kind of KINDS) {
    const count = buyers.filter(({paysUpTo}) => paysUpTo[kind] !== undefined).length;
    assert.ok(kind === 'other' ? count === 0 : count >= 2, `${kind}: ${count}`);
  }
  assert.equal(findSale({...mango(100), product: {hi: 'शहद', en: 'Honey', kind: 'other'}}).most, 0);
});
