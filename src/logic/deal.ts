// Works out everything after her note: who can buy it, what she earns, a shared order and the answer to a low offer.
// Every screen reads its numbers from here.
import {bigOrders, buyers, type Buyer, type BuyerId} from '../data/story.ts';
import {unitOf, type Details} from './note.ts';
import {checkPrice, counterOffer, stepFor, times, type Costs, type PriceCheck} from './price.ts';

export type Match = Pick<Buyer, 'id' | 'km' | 'perWeek'> & {paysUpTo: number};

const SHOWN = 3;
const FAR_KM = 15;

/** The buyers for her product who pay her price, best first. At most three. */
export function findBuyers({product, perWeek, price}: Details): Match[] {
  const found = buyers.flatMap(({paysUpTo, ...buyer}) => {
    const pays = paysUpTo[product.kind];
    if (pays === undefined || pays < price) return [];
    // Out of 100: how much of her week they take, how near they are, and how much above her price they can go
    const takes = Math.min(1, buyer.perWeek / perWeek) * 50;
    const near = Math.max(0, 1 - buyer.km / FAR_KM) * 30;
    const room = Math.min(1, (pays - price) / price / 0.1) * 20;
    return [{match: {...buyer, paysUpTo: pays}, score: takes + near + room}];
  });
  return found.toSorted((a, b) => b.score - a.score).slice(0, SHOWN).map(({match}) => match);
}

export type Group = {
  buyer: BuyerId;
  amount: number;
  price: number;
  /** All that the group can make, in rupees */
  total: number;
  /** What she earns on one lot, and with her whole part */
  profit: number;
  earns: number;
  /** Her part comes first. Number 1 is her. */
  split: {id: number; amount: number}[];
  missing: number;
};

/** A big order, shared. There is none if she can fill it alone, or if its price isn't safe for her. */
export function findGroup({product, perWeek}: Details, costs: Costs): Group | undefined {
  const order = bigOrders[product.kind];
  if (!order || perWeek >= order.amount) return;
  const {status, profit} = checkPrice(order.pays, costs);
  if (status !== 'safe') return;

  let left = order.amount;
  const split: Group['split'] = [];
  for (const [i, makes] of [perWeek, ...order.others].entries()) {
    const amount = Math.min(left, makes);
    if (amount > 0) split.push({id: i + 1, amount});
    left = Math.round((left - amount) * 1000) / 1000;
  }
  const {lot} = unitOf(product);
  return {
    buyer: order.buyer, amount: order.amount, price: order.pays, profit, split, missing: left,
    total: times(order.pays, (order.amount - left) / lot),
    earns: times(profit, split[0].amount / lot),
  };
}

export type Counter = {asks: number; atAsked: PriceCheck; suggest: number; atSuggested: PriceCheck};

/** A made-up offer, about a sixth less than her price. ₹180 becomes ₹150. */
export function sampleOffer(price: number) {
  const step = stepFor(price);
  return Math.max(1, Math.round((price * 5) / 6 / step) * step);
}

function answerBuyer(asks: number, price: number, costs: Costs): Counter {
  const suggest = counterOffer(asks, price, costs);
  return {asks, atAsked: checkPrice(asks, costs), suggest, atSuggested: checkPrice(suggest, costs)};
}

/** What is known before she says her costs */
export type Sale = {
  details: Details;
  matches: Match[];
  /** The most that any buyer pays for her product. 0 means that nobody wants it. */
  most: number;
  buyer?: Match;
  /** What she sells to this buyer in a week: not more than she makes, and not more than they need */
  amount: number;
};

export function findSale(details: Details, buyerId?: BuyerId): Sale {
  const {product, perWeek} = details;
  const chosen = buyers.find(({id}) => id === buyerId);
  const pays = chosen?.paysUpTo[product.kind];
  const buyer = chosen && pays !== undefined ? {id: chosen.id, km: chosen.km, perWeek: chosen.perWeek, paysUpTo: pays} : undefined;
  return {
    details,
    matches: findBuyers(details),
    most: Math.max(0, ...buyers.flatMap(({paysUpTo}) => paysUpTo[product.kind] ?? [])),
    buyer,
    amount: Math.min(perWeek, buyer?.perWeek ?? perWeek),
  };
}

/** The sale with her costs. Until she has said them all there is no deal, so no screen can show a profit. */
export type Deal = Sale & {
  costs: Costs;
  check: PriceCheck;
  profitPerWeek: number;
  /** What her hours are worth in that week. They are in the costs, so this money is hers too. */
  timePerWeek: number;
  group?: Group;
  /** Only when a buyer has offered a price */
  counter?: Counter;
};

export function makeDeal(sale: Sale, costs: Costs, asks?: number): Deal {
  const {details, amount} = sale;
  const check = checkPrice(details.price, costs);
  const lots = amount / unitOf(details.product).lot;
  return {
    ...sale,
    costs,
    check,
    profitPerWeek: times(check.profit, lots),
    timePerWeek: times(check.time, lots),
    group: findGroup(details, costs),
    counter: asks === undefined ? undefined : answerBuyer(asks, details.price, costs),
  };
}
