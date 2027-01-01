import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words, type Line} from './data/words';
import type {Deal} from './logic/deal';
import type {Costs, PriceCheck} from './logic/price';
import {Ask, Note, Words} from './Words';

const {title, make, deliver, total, price, result, perWeek, lowest, noSafeBuyer, sampleCosts, rupees} = words.cost;

function Row({line, amount, isStrong}: {line: Line; amount: number; isStrong?: boolean}) {
  return (
    <div className={isStrong ? 'bb-sum bb-strong' : 'bb-sum'}>
      <dt><Words line={line} size={isStrong ? 'xl' : 'lg'} /></dt>
      <dd><Text size={isStrong ? '3xl' : 'xl'} weight="bold" hasTabularNumbers>{rupees(amount)}</Text></dd>
    </div>
  );
}

/** What it means for her. A loss is red, with a warning sign and in words. */
export function Result({status, line, more}: {status: PriceCheck['status']; line: Line; more?: Line}) {
  return (
    <div className="bb-result" data-status={status}>
      {status === 'loss' && <Icon icon="warning" size="lg" />}
      <div>
        <Words line={line} size="xl" weight="bold" />
        {more && <Words line={more} />}
      </div>
    </div>
  );
}

/** Her two costs, read back before anything is worked out from them */
export function HerCosts({costs}: {costs: Costs}) {
  return (
    <>
      <Ask line={words.costs.title} size="title" />
      <dl className="bb-rows bb-light">
        <Row line={make} amount={costs.makePerKg} isStrong />
        <Row line={deliver} amount={costs.deliverPerKg} isStrong />
      </dl>
      {costs.isSample && <Note line={sampleCosts} />}
    </>
  );
}

/** The sums are done in src/logic */
export function CostCheck({deal}: {deal: Deal}) {
  const {check, costs, details, most} = deal;
  return (
    <>
      <Ask line={title} size="title" />
      <div className="bb-rows bb-light">
        <dl>
          <Row line={make} amount={costs.makePerKg} />
          <Row line={deliver} amount={costs.deliverPerKg} />
          <Row line={total} amount={check.costPerKg} isStrong />
          <Row line={price} amount={details.pricePerKg} isStrong />
        </dl>
        <Result
          status={check.status}
          line={result(check.profitPerKg)}
          more={check.status === 'safe' ? perWeek(deal) : lowest(check)}
        />
      </div>
      {check.status !== 'safe' && most < check.lowestSafe && <Words line={noSafeBuyer(check)} weight="semibold" />}
      {costs.isSample && <Note line={sampleCosts} />}
    </>
  );
}
