import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {story} from './data/story';
import {words, type Line} from './data/words';
import {Words} from './Words';

function Row({line, rupees, isStrong}: {line: Line; rupees: number; isStrong?: boolean}) {
  return (
    <div className="bb-sum">
      <dt><Words line={line} /></dt>
      <dd><Text size="lg" weight={isStrong ? 'bold' : 'normal'} hasTabularNumbers>{`₹${rupees}`}</Text></dd>
    </div>
  );
}

/** The sums are done in story.ts. A result below zero is a loss: red, with a warning sign and in words. */
export function CostCheck({price, result}: {price: number; result: number}) {
  const {title, make, deliver, total, price: priceWords} = words.cost;
  const isLoss = result < 0;
  return (
    <>
      <Words line={title} weight="semibold" />
      <dl className="bb-sums">
        <Row line={make} rupees={story.costs.makePerKg} />
        <Row line={deliver} rupees={story.costs.deliverPerKg} />
        <Row line={total} rupees={story.costs.totalPerKg} isStrong />
        <Row line={priceWords} rupees={price} isStrong />
      </dl>
      <div className={isLoss ? 'bb-result bb-loss' : 'bb-result'}>
        {isLoss && <Icon icon="warning" size="lg" />}
        <Words line={words.cost.result(result)} size="xl" weight="bold" />
      </div>
    </>
  );
}
