// Works out everything after her note: who can buy it, what she earns, a shared order and a counter-offer.
// Every screen reads its numbers from here.
import {buyers, groupOrder, producers, sampleCosts, type Buyer, type BuyerId} from '../data/story.ts';
import type {Details} from './note.ts';
import {checkPrice, counterOffer, inAll, type Costs, type PriceCheck} from './price.ts';

export type Reason = 'takesAll' | 'paysMost' | 'paysMostFar' | 'nearest' | 'paysPrice';
export type Match = Pick<Buyer, 'id' | 'km' | 'kgPerWeek'> & {paysUpTo: number; reason: Reason};

const SHOWN = 3;
const FAR_KM = 15;

/** The buyers for her product who pay her price, best first. At most three. */
export function findBuyers({product, kgPerWeek, pricePerKg}: Details): Match[] {
  const found = buyers.flatMap(({paysUpTo, ...buyer}) => {
    const pays = paysUpTo[product.kind];
    if (pays === undefined || pays < pricePerKg) return [];
    // Out of 100: how much of her week they take, how near they are, and how much above her price they can go
    const takes = Math.min(1, buyer.kgPerWeek / kgPerWeek) * 50;
    const near = Math.max(0, 1 - buyer.km / FAR_KM) * 30;
    const room = Math.min(1, (pays - pricePerKg) / pricePerKg / 0.1) * 20;
    return [{...buyer, paysUpTo: pays, score: takes + near + room}];
  });
  const best = found.sort((a, b) => b.score - a.score).slice(0, SHOWN);

  const most = Math.max(...best.map((buyer) => buyer.paysUpTo));
  const isOnly = best.filter((buyer) => buyer.paysUpTo === most).length === 1;
  const [nearest, farthest] = [Math.min(...best.map(({km}) => km)), Math.max(...best.map(({km}) => km))];
  return best.map(({id, km, kgPerWeek: needs, paysUpTo}, i) => {
    const paysMost = i > 0 && isOnly && paysUpTo === most;
    const reason: Reason = paysMost
      ? km === farthest ? 'paysMostFar' : 'paysMost'
      : needs >= kgPerWeek ? 'takesAll' : km === nearest && best.length > 1 ? 'nearest' : 'paysPrice';
    return {id, km, kgPerWeek: needs, paysUpTo, reason};
  });
}

export type Group = {
  buyer: BuyerId;
  kg: number;
  pricePerKg: number;
  /** All the kilos that the group can fill, in rupees */
  total: number;
  profitPerKg: number;
  /** Her part comes first. Number 1 is her. */
  split: {id: number; kg: number}[];
  missingKg: number;
};

/** A big order, shared. There is none if she can fill it alone, or if its price isn't safe for her. */
export function findGroup({product, kgPerWeek}: Details, costs: Costs): Group | undefined {
  const pricePerKg = groupOrder.paysPerKg[product.kind];
  if (pricePerKg === undefined || kgPerWeek >= groupOrder.kg) return;
  const {status, profitPerKg} = checkPrice(pricePerKg, costs);
  if (status !== 'safe') return;

  let left = groupOrder.kg;
  const split: Group['split'] = [];
  for (const producer of [{id: 1, kgPerWeek}, ...producers]) {
    const kg = Math.min(left, producer.kgPerWeek);
    if (kg > 0) split.push({id: producer.id, kg});
    left = Math.round((left - kg) * 1000) / 1000;
  }
  const {buyer, kg} = groupOrder;
  return {buyer, kg, pricePerKg, total: inAll(pricePerKg, kg - left), profitPerKg, split, missingKg: left};
}

export type Counter = {asks: number; atAsked: PriceCheck; suggest: number; profitAtSuggested: number};

/** A made-up buyer who asks for about a sixth less. ₹180 becomes ₹150. */
const sampleAsk = (pricePerKg: number) => Math.round((pricePerKg * 5) / 6 / 5) * 5 || 1;

function answerBuyer(pricePerKg: number, costs: Costs): Counter {
  const asks = sampleAsk(pricePerKg);
  const suggest = counterOffer(asks, pricePerKg, costs);
  return {asks, atAsked: checkPrice(asks, costs), suggest, profitAtSuggested: checkPrice(suggest, costs).profitPerKg};
}

export type Deal = {
  details: Details;
  costs: Costs;
  matches: Match[];
  /** When nobody pays her price: the most that a buyer pays for her product, if that is safe for her */
  mostPaid?: number;
  /** Does any buyer want this product at all? */
  isWanted: boolean;
  buyer?: Match;
  /** What she sells to this buyer in a week: not more than she makes, and not more than they need */
  kg: number;
  check: PriceCheck;
  profitPerWeek: number;
  group?: Group;
  counter: Counter;
};

export function makeDeal(details: Details, buyerId?: BuyerId, costs: Costs = sampleCosts): Deal {
  const {product, kgPerWeek, pricePerKg} = details;
  const check = checkPrice(pricePerKg, costs);
  const matches = findBuyers(details);
  const prices = buyers.flatMap(({paysUpTo}) => paysUpTo[product.kind] ?? []);
  const most = Math.max(0, ...prices);
  const chosen = buyers.find(({id}) => id === buyerId);
  const pays = chosen?.paysUpTo[product.kind];
  const buyer =
    matches.find(({id}) => id === buyerId) ??
    (chosen && pays !== undefined
      ? {id: chosen.id, km: chosen.km, kgPerWeek: chosen.kgPerWeek, paysUpTo: pays, reason: 'paysPrice' as const}
      : undefined);
  const kg = Math.min(kgPerWeek, buyer?.kgPerWeek ?? kgPerWeek);
  return {
    details,
    costs,
    matches,
    mostPaid: matches.length === 0 && most >= check.lowestSafe ? most : undefined,
    isWanted: prices.length > 0,
    buyer,
    kg,
    check,
    profitPerWeek: inAll(check.profitPerKg, kg),
    group: findGroup(details, costs),
    counter: answerBuyer(pricePerKg, costs),
  };
}
