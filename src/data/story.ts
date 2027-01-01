// The people and numbers that are made up: SAMPLE DATA. Sums on them are done in src/logic.
import type {Details, Kind} from '../logic/note.ts';
import type {Costs} from '../logic/price.ts';

/** Meena's own note. The demo uses it when the voice service can't be reached. At this price she loses money, so the warning comes early. */
export const sampleDetails: Details = {
  product: {hi: 'आम का अचार', en: 'Mango pickle', kind: 'mango_pickle'},
  kgPerWeek: 20,
  pricePerKg: 150,
};
export const sellerName = 'Meena';

/** Only for the sample note. Everyone else is asked for her own costs. */
export const sampleCosts: Costs = {makePerKg: 140, deliverPerKg: 15, isSample: true};

export type BuyerId = 'canteen' | 'hostel' | 'hotel' | 'women' | 'sweets' | 'store';
export type Buyer = {
  id: BuyerId;
  km: number;
  kgPerWeek: number;
  /** What they buy, and the most they pay for one kilo */
  paysUpTo: Partial<Record<Kind, number>>;
};

export const buyers: readonly Buyer[] = [
  {
    id: 'canteen', km: 3, kgPerWeek: 20,
    paysUpTo: {mango_pickle: 185, lemon_pickle: 160, other_pickle: 180, papad: 210, snacks: 270},
  },
  {
    id: 'hostel', km: 6, kgPerWeek: 15,
    paysUpTo: {mango_pickle: 180, other_pickle: 175, papad: 200, snacks: 260, spices: 320},
  },
  {
    id: 'hotel', km: 9, kgPerWeek: 10,
    paysUpTo: {mango_pickle: 190, lemon_pickle: 175, other_pickle: 190, papad: 230, sweets: 420, spices: 350, ghee: 850},
  },
  {
    id: 'women', km: 4, kgPerWeek: 10,
    paysUpTo: {mango_pickle: 170, lemon_pickle: 170, snacks: 250, sweets: 380, bakery: 400},
  },
  {id: 'sweets', km: 5, kgPerWeek: 12, paysUpTo: {sweets: 450, snacks: 280, ghee: 820, bakery: 450}},
  {
    id: 'store', km: 2, kgPerWeek: 8,
    paysUpTo: {lemon_pickle: 168, other_pickle: 170, papad: 220, spices: 340, ghee: 800, bakery: 420},
  },
];

/** One big order, and two more producers who can share it */
export const groupOrder: {buyer: BuyerId; kg: number; paysPerKg: Partial<Record<Kind, number>>} = {
  buyer: 'hostel',
  kg: 60,
  paysPerKg: {mango_pickle: 175, lemon_pickle: 170, other_pickle: 170, papad: 195, snacks: 250},
};
export const producers: readonly {id: number; kgPerWeek: number}[] = [
  {id: 2, kgPerWeek: 25},
  {id: 3, kgPerWeek: 20},
];
