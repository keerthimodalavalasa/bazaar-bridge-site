// All the sums about money. No AI here, and no sums in the screens.

export type Costs = {
  makePerKg: number;
  deliverPerKg: number;
  /** From the sample story, not from her */
  isSample?: boolean;
};

/** Has she said both? */
export const hasAllCosts = (costs?: Partial<Costs>): costs is Costs =>
  costs?.makePerKg !== undefined && costs.deliverPerKg !== undefined;

/** She should keep at least this much on every kilo */
export const MIN_PROFIT = 10;

const paise = (rupees: number) => Math.round(rupees * 100) / 100;

export type PriceCheck = {
  costPerKg: number;
  /** Below zero is a loss */
  profitPerKg: number;
  lowestSafe: number;
  /** loss: below her cost. low: she keeps something, but too little. */
  status: 'loss' | 'low' | 'safe';
};

export function checkPrice(pricePerKg: number, {makePerKg, deliverPerKg}: Costs): PriceCheck {
  const costPerKg = paise(makePerKg + deliverPerKg);
  const profitPerKg = paise(pricePerKg - costPerKg);
  const lowestSafe = Math.ceil(costPerKg + MIN_PROFIT);
  const status = profitPerKg < 0 ? 'loss' : pricePerKg < lowestSafe ? 'low' : 'safe';
  return {costPerKg, profitPerKg, lowestSafe, status};
}

export const inAll = (perKg: number, kg: number) => paise(perKg * kg);

const upToFive = (rupees: number) => Math.ceil(rupees / 5) * 5;

/**
 * The price to answer with when a buyer asks for less: halfway between her price and the lowest she can take,
 * rounded up to ₹5. It is never below her safe price, never below what the buyer offers, and never above her price.
 * If her own price isn't safe, it is the safe price.
 */
export function counterOffer(asks: number, pricePerKg: number, costs: Costs): number {
  const {lowestSafe} = checkPrice(pricePerKg, costs);
  const lowest = Math.max(lowestSafe, asks);
  return Math.max(lowest, Math.min(pricePerKg, upToFive((lowest + pricePerKg) / 2)));
}
