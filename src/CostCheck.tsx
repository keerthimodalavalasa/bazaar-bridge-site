import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words, type Line} from './data/words';
import type {Deal} from './logic/deal';
import type {Costs} from './logic/price';
import {Note, Words} from './Words';

const {title, make, deliver, total, price, result, perWeek, lowest, noSafeBuyer, sampleCosts, rupees} = words.cost;

function Row({line, amount, isStrong}: {line: Line; amount: number; isStrong?: boolean}) {
  return (
    <div className="bb-sum">
      <dt><Words line={line} /></dt>
      <dd><Text size="lg" weight={isStrong ? 'bold' : 'normal'} hasTabularNumbers>{rupees(amount)}</Text></dd>
    </div>
  );
}

/** Her two costs, read back before anything is worked out from them */
export function HerCosts({costs}: {costs: Costs}) {
  return (
    <>
      <Words line={words.costs.title} weight="semibold" />
      <dl className="bb-sums">
        <Row line={make} amount={costs.makePerKg} isStrong />
        <Row line={deliver} amount={costs.deliverPerKg} isStrong />
      </dl>
      {costs.isSample && <Note line={sampleCosts} />}
    </>
  );
}

/** The sums are done in src/logic. A loss is red, with a warning sign and in words. */
export function CostCheck({deal}: {deal: Deal}) {
  const {check, costs, details, most} = deal;
  const isLoss = check.status === 'loss';
  return (
    <>
      <Words line={title} weight="semibold" />
      <dl className="bb-sums">
        <Row line={make} amount={costs.makePerKg} />
        <Row line={deliver} amount={costs.deliverPerKg} />
        <Row line={total} amount={check.costPerKg} isStrong />
        <Row line={price} amount={details.pricePerKg} isStrong />
      </dl>
      <div className="bb-lines">
        <div className={isLoss ? 'bb-result bb-loss' : 'bb-result'}>
          {isLoss && <Icon icon="warning" size="lg" />}
          <div>
            <Words line={result(check.profitPerKg)} size="xl" weight="bold" />
            <Words line={check.status === 'safe' ? perWeek(deal) : lowest(check)} weight="semibold" />
          </div>
        </div>
        {check.status !== 'safe' && most < check.lowestSafe && <Words line={noSafeBuyer(check)} weight="semibold" />}
        {costs.isSample && <Note line={sampleCosts} />}
      </div>
    </>
  );
}
