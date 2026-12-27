// The one example the whole demo uses. Everything here is made up: SAMPLE DATA.
// The numbers come from the team's GHCI plan. Change them there first, then here.
// This file only holds numbers for the screens. It is not the pricing code.

export const story = {
  isSample: true,
  seller: {name: 'Meena', product: 'Mango pickle', kgPerWeek: 20, pricePerKg: 180},

  costs: {makePerKg: 140, deliverPerKg: 15, totalPerKg: 155, profitPerKg: 25},

  // Sample buyers. Swap in the team's own sample data when it is ready.
  buyers: [
    {id: 'canteen', name: 'College canteen', km: 3, kgPerWeek: 20, paysUpTo: 185, reason: 'Needs what you make in a week'},
    {id: 'hostel', name: 'Student hostel', km: 6, kgPerWeek: 15, paysUpTo: 180, reason: 'Pays your price'},
    {id: 'hotel', name: 'Small hotel', km: 9, kgPerWeek: 10, paysUpTo: 190, reason: 'Pays the most, but is farther away'},
  ],

  groupOrder: {
    buyer: 'Student hostel',
    kg: 60,
    when: 'this week',
    split: [
      {name: 'Meena', kg: 20},
      {name: 'Producer 2', kg: 25},
      {name: 'Producer 3', kg: 15},
    ],
  },

  counter: {buyerAsks: 150, resultPerKg: -5, minProfitPerKg: 10, lowestSafe: 165, suggest: 175, earnAtSuggested: 20},
} as const;

export type Buyer = (typeof story.buyers)[number];

export const findBuyer = (id?: Buyer['id']): Buyer => story.buyers.find((buyer) => buyer.id === id) ?? story.buyers[0];
