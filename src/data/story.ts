// The buyers and the big orders that are made up: SAMPLE DATA. Sums on them are done in src/logic.
import type {Kind} from '../logic/note.ts';

export type BuyerId =
  | 'canteen' | 'hostel' | 'hotel' | 'women' | 'sweets' | 'store'
  | 'tea' | 'cafe' | 'lassi' | 'caterer' | 'kitchen' | 'chaat' | 'boutique' | 'craft' | 'cloth'
  | 'temple' | 'decorator' | 'florist' | 'dhaba' | 'grocer' | 'puja' | 'trader';
export type Buyer = {
  id: BuyerId;
  km: number;
  /** In kilos or in pieces, as it is sold */
  perWeek: number;
  /** What they buy, and the most they pay for one lot */
  paysUpTo: Partial<Record<Kind, number>>;
};

export const buyers: readonly Buyer[] = [
  {
    id: 'canteen', km: 3, perWeek: 20,
    paysUpTo: {mango_pickle: 185, lemon_pickle: 160, other_pickle: 180, papad: 210, snacks: 270},
  },
  {
    id: 'hostel', km: 6, perWeek: 15,
    paysUpTo: {mango_pickle: 180, other_pickle: 175, papad: 200, snacks: 260, spices: 320},
  },
  {
    id: 'hotel', km: 9, perWeek: 10,
    paysUpTo: {
      mango_pickle: 190, lemon_pickle: 175, other_pickle: 190, papad: 230, sweets: 420, spices: 350, ghee: 850, mushrooms: 185,
    },
  },
  {
    id: 'women', km: 4, perWeek: 10,
    paysUpTo: {mango_pickle: 170, lemon_pickle: 170, snacks: 250, sweets: 380, bakery: 400},
  },
  {id: 'sweets', km: 5, perWeek: 12, paysUpTo: {sweets: 450, snacks: 280, ghee: 820, bakery: 450}},
  {
    id: 'store', km: 2, perWeek: 8,
    paysUpTo: {lemon_pickle: 168, other_pickle: 170, papad: 220, spices: 340, ghee: 800, bakery: 420},
  },

  // For the six sample makers
  {id: 'tea', km: 3, perWeek: 600, paysUpTo: {clay_cups: 270}},
  {id: 'cafe', km: 5, perWeek: 300, paysUpTo: {clay_cups: 290}},
  {id: 'lassi', km: 2, perWeek: 400, paysUpTo: {clay_cups: 240}},
  {id: 'caterer', km: 8, perWeek: 1000, paysUpTo: {leaf_plates: 165}},
  {id: 'kitchen', km: 4, perWeek: 700, paysUpTo: {leaf_plates: 155}},
  {id: 'chaat', km: 2, perWeek: 200, paysUpTo: {leaf_plates: 145}},
  {id: 'boutique', km: 11, perWeek: 10, paysUpTo: {dupattas: 380}},
  {id: 'craft', km: 4, perWeek: 12, paysUpTo: {dupattas: 345}},
  {id: 'cloth', km: 2, perWeek: 6, paysUpTo: {dupattas: 325}},
  {id: 'temple', km: 1, perWeek: 150, paysUpTo: {garlands: 32}},
  {id: 'decorator', km: 7, perWeek: 120, paysUpTo: {garlands: 35}},
  {id: 'florist', km: 3, perWeek: 60, paysUpTo: {garlands: 29}},
  {id: 'dhaba', km: 6, perWeek: 15, paysUpTo: {mushrooms: 170}},
  {id: 'grocer', km: 2, perWeek: 8, paysUpTo: {mushrooms: 150}},
  {id: 'puja', km: 2, perWeek: 10, paysUpTo: {incense: 135}},
  {id: 'trader', km: 12, perWeek: 25, paysUpTo: {incense: 125}},
];

/** One big order that is too much for her alone, and how much two more producers can make of it */
export type BigOrder = {buyer: BuyerId; amount: number; pays: number; others: readonly [number, number]};
const hostelFood = (pays: number): BigOrder => ({buyer: 'hostel', amount: 60, pays, others: [25, 20]});
export const bigOrders: Partial<Record<Kind, BigOrder>> = {
  mango_pickle: hostelFood(175),
  lemon_pickle: hostelFood(170),
  other_pickle: hostelFood(170),
  papad: hostelFood(195),
  snacks: hostelFood(250),
  mushrooms: {buyer: 'hotel', amount: 40, pays: 150, others: [14, 11]},
  clay_cups: {buyer: 'tea', amount: 1500, pays: 265, others: [500, 400]},
  leaf_plates: {buyer: 'caterer', amount: 2500, pays: 145, others: [900, 600]},
  garlands: {buyer: 'decorator', amount: 400, pays: 30, others: [130, 120]},
};
