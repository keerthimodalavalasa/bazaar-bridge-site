// All the sums about money. No AI here, and no sums in the screens.
// Every price and cost is for one lot: one kilo, one piece or 100 pieces. See Unit in note.ts.

export type Costs = {
  /** Clay, flowers, gas, packing */
  make: number;
  /** Her own time */
  minutes: number;
  /** What an hour of her time is worth, in rupees */
  rate: number;
  deliver: number;
  /** From a sample maker, not from her */
  isSample?: boolean;
};

/** The page suggests this for an hour of her time. She sees it, hears it and can change it before it counts. */
export const START_RATE = 60;

/** Has she said all of them? */
export const hasAllCosts = (costs?: Partial<Costs>): costs is Costs =>
  costs?.make !== undefined && costs.minutes !== undefined && costs.rate !== undefined && costs.deliver !== undefined;

const paise = (rupees: number) => Math.round(rupees * 100) / 100;

export const timeCost = ({minutes, rate}: Pick<Costs, 'minutes' | 'rate'>) => paise((minutes / 60) * rate);

/** A safe price leaves her at least ₹10 of every ₹100, after her costs and her own time */
const KEEPS = 0.1;

/** Large prices move in steps of ₹5 */
export const stepFor = (rupees: number) => (rupees >= 100 ? 5 : 1);
const upTo = (rupees: number, step: number) => Math.ceil(rupees / step - 1e-9) * step;

export type PriceCheck = {
  /** Her hours, in rupees */
  time: number;
  /** Everything she spends, with her hours */
  cost: number;
  /** Below zero is a loss */
  profit: number;
  lowestSafe: number;
  /** loss: below her cost. low: she keeps something, but too little. */
  status: 'loss' | 'low' | 'safe';
};

export function checkPrice(price: number, costs: Costs): PriceCheck {
  const time = timeCost(costs);
  const cost = paise(costs.make + time + costs.deliver);
  const profit = paise(price - cost);
  const safe = cost / (1 - KEEPS);
  const lowestSafe = Math.max(1, upTo(safe, stepFor(safe)));
  return {time, cost, profit, lowestSafe, status: profit < 0 ? 'loss' : price < lowestSafe ? 'low' : 'safe'};
}

/** What is left if her time isn't counted, and what that pays her for one hour of work. It explains a loss that she can't see in her purse. */
export function withoutTime(price: number, {make, minutes, deliver}: Costs): {left: number; perHour: number} | undefined {
  if (minutes <= 0) return;
  const left = paise(price - make - deliver);
  const perHour = (left / minutes) * 60;
  return {left, perHour: perHour >= 10 ? Math.round(perHour) : paise(perHour)};
}

export const times = (rupees: number, lots: number) => paise(rupees * lots);

/** The lowest and highest price on the ruler, so that her price and the safe one are both on it */
export function rulerFor(price: number, costs: Costs) {
  const {cost, lowestSafe} = checkPrice(price, costs);
  const step = stepFor(Math.max(price, lowestSafe));
  return {
    step,
    min: Math.max(step, Math.floor((Math.min(price, cost) * 0.7) / step) * step),
    max: upTo(Math.max(price, lowestSafe) * 1.3, step),
  };
}

/**
 * The price to answer with when a buyer asks for less: halfway between her price and the lowest she can take.
 * It is never below her safe price, never below what the buyer offers, and never above her price.
 * If her own price isn't safe, it is the safe price.
 */
export function counterOffer(asks: number, price: number, costs: Costs): number {
  const lowest = Math.max(checkPrice(price, costs).lowestSafe, asks);
  return Math.max(lowest, Math.min(price, upTo((lowest + price) / 2, stepFor(price))));
}
