// Works out everything after her note: who can buy it, what she earns, a shared order and the answer to a low offer.
// Every screen reads its numbers from here.
import {buyers, groupOrder, producers, type Buyer, type BuyerId} from '../data/story.ts';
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

/** A made-up offer, about a sixth less than her price. ₹180 becomes ₹150. */
export const sampleOffer = (pricePerKg: number) => Math.round((pricePerKg * 5) / 6 / 5) * 5 || 1;

function answerBuyer(asks: number, pricePerKg: number, costs: Costs): Counter {
  const suggest = counterOffer(asks, pricePerKg, costs);
  return {asks, atAsked: checkPrice(asks, costs), suggest, profitAtSuggested: checkPrice(suggest, costs).profitPerKg};
}

/** What is known before she says her costs */
export type Sale = {
  details: Details;
  matches: Match[];
  /** The most that any buyer pays for her product. 0 means that nobody wants it. */
  most: number;
  buyer?: Match;
  /** What she sells to this buyer in a week: not more than she makes, and not more than they need */
  kg: number;
};

export function findSale(details: Details, buyerId?: BuyerId): Sale {
  const {product, kgPerWeek} = details;
  const matches = findBuyers(details);
  const chosen = buyers.find(({id}) => id === buyerId);
  const pays = chosen?.paysUpTo[product.kind];
  const buyer =
    matches.find(({id}) => id === buyerId) ??
    (chosen && pays !== undefined
      ? {id: chosen.id, km: chosen.km, kgPerWeek: chosen.kgPerWeek, paysUpTo: pays, reason: 'paysPrice' as const}
      : undefined);
  return {
    details,
    matches,
    most: Math.max(0, ...buyers.flatMap(({paysUpTo}) => paysUpTo[product.kind] ?? [])),
    buyer,
    kg: Math.min(kgPerWeek, buyer?.kgPerWeek ?? kgPerWeek),
  };
}

/** The sale with her costs. Without both costs there is no deal, so no screen can show a profit. */
export type Deal = Sale & {
  costs: Costs;
  check: PriceCheck;
  profitPerWeek: number;
  group?: Group;
  /** Only when a buyer has offered a price */
  counter?: Counter;
};

export function makeDeal(sale: Sale, costs: Costs, asks?: number): Deal {
  const {details, kg} = sale;
  const check = checkPrice(details.pricePerKg, costs);
  return {
    ...sale,
    costs,
    check,
    profitPerWeek: inAll(check.profitPerKg, kg),
    group: findGroup(details, costs),
    counter: asks === undefined ? undefined : answerBuyer(asks, details.pricePerKg, costs),
  };
}
