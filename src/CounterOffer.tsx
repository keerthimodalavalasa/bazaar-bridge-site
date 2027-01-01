import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import type {Counter} from './logic/deal';
import type {PriceCheck} from './logic/price';
import {Words} from './Words';

type Props = {counter: Counter; check: PriceCheck; isAccepted?: boolean};

/** The buyer's price with what it means for her. When she accepts, the price changes in the same place. */
export function CounterOffer({counter, check, isAccepted}: Props) {
  const {asks, offered, suggest, why} = words.counter;
  const {result, rupees} = words.cost;
  const isLoss = counter.atAsked.status === 'loss';
  const isSamePrice = counter.suggest === counter.asks;
  return (
    <div className="bb-lines">
      <Words line={isAccepted ? offered(counter) : asks(counter)} size="lg" weight="semibold" />
      {isAccepted ? (
        <div className="bb-result bb-ask">
          <div>
            {!isSamePrice && <del><Text color="secondary" size="lg">{rupees(counter.asks)}</Text></del>}
            <div className="bb-enter">
              <Text size="3xl" weight="bold">{rupees(counter.suggest)}</Text>
            </div>
          </div>
          <Words line={result(counter.profitAtSuggested)} weight="semibold" />
        </div>
      ) : (
        <>
          <div className={isLoss ? 'bb-loss bb-ask' : 'bb-result bb-ask'}>
            <Text size="3xl" weight="bold">{rupees(counter.asks)}</Text>
            {isLoss && <Icon icon="warning" size="lg" />}
            <Words line={result(counter.atAsked.profitPerKg)} weight="semibold" />
          </div>
          <div>
            <Words line={suggest(counter)} size="xl" weight="bold" />
            <Words line={why(check)} />
          </div>
        </>
      )}
    </div>
  );
}
