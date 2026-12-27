// Fails the build if the sample numbers stop adding up.
import {story} from './story.ts';

export function checkStory(): string[] {
  const {seller, costs, groupOrder, counter} = story;
  const problems: string[] = [];
  const expect = (ok: boolean, message: string) => {
    if (!ok) problems.push(message);
  };
  expect(costs.makePerKg + costs.deliverPerKg === costs.totalPerKg, 'Making plus delivery must equal the total cost');
  expect(seller.pricePerKg - costs.totalPerKg === costs.profitPerKg, 'Price minus cost must equal the profit');
  expect(groupOrder.split.reduce((sum, p) => sum + p.kg, 0) === groupOrder.kg, 'The group split must equal the order');
  expect(counter.buyerAsks - costs.totalPerKg === counter.resultPerKg, 'The loss at the asked price is wrong');
  expect(costs.totalPerKg + counter.minProfitPerKg === counter.lowestSafe, 'The lowest safe price is wrong');
  expect(counter.suggest >= counter.lowestSafe, 'The suggested price is below the lowest safe price');
  expect(counter.suggest - costs.totalPerKg === counter.earnAtSuggested, 'The profit at the suggested price is wrong');
  return problems;
}
