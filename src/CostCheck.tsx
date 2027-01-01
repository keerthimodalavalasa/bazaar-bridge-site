import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words, type Line} from './data/words';
import type {Deal} from './logic/deal';
import {Note, Words} from './Words';

function Row({line, rupees, isStrong}: {line: Line; rupees: number; isStrong?: boolean}) {
  return (
    <div className="bb-sum">
      <dt><Words line={line} /></dt>
      <dd><Text size="lg" weight={isStrong ? 'bold' : 'normal'} hasTabularNumbers>{words.cost.rupees(rupees)}</Text></dd>
    </div>
  );
}

/** The sums are done in src/logic. A loss is red, with a warning sign and in words. */
export function CostCheck({deal}: {deal: Deal}) {
  const {title, make, deliver, total, price, result, perWeek, lowest, sampleCosts} = words.cost;
  const {check, costs, details} = deal;
  const isLoss = check.status === 'loss';
  return (
    <>
      <Words line={title} weight="semibold" />
      <dl className="bb-sums">
        <Row line={make} rupees={costs.makePerKg} />
        <Row line={deliver} rupees={costs.deliverPerKg} />
        <Row line={total} rupees={check.costPerKg} isStrong />
        <Row line={price} rupees={details.pricePerKg} isStrong />
      </dl>
      <div className={isLoss ? 'bb-result bb-loss' : 'bb-result'}>
        {isLoss && <Icon icon="warning" size="lg" />}
        <div>
          <Words line={result(check.profitPerKg)} size="xl" weight="bold" />
          <Words line={check.status === 'safe' ? perWeek(deal) : lowest(check)} weight="semibold" />
        </div>
      </div>
      <Note line={sampleCosts} />
    </>
  );
}
