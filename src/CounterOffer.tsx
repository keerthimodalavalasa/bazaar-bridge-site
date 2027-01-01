import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import type {Counter} from './logic/deal';
import type {PriceCheck} from './logic/price';
import {Ask, Words} from './Words';

/** The buyer's price with what it means for her, and the price to answer with */
export function CounterOffer({counter, check}: {counter: Counter; check: PriceCheck}) {
  const {asks, suggest, why} = words.counter;
  const {result, rupees} = words.cost;
  const {atAsked} = counter;
  return (
    <>
      <Ask line={asks(counter)} size="title" />
      <div className="bb-rows bb-light">
        <div className="bb-result bb-offer" data-status={atAsked.status === 'loss' ? 'loss' : 'low'}>
          <Text size="3xl" weight="bold">{rupees(counter.asks)}</Text>
          <Words line={result(atAsked.profitPerKg)} weight="semibold" />
          {atAsked.status === 'loss' && <Icon icon="warning" size="lg" />}
        </div>
        <div className="bb-padded">
          <Words line={suggest(counter)} size="2xl" weight="bold" />
          <Words line={why(check)} />
        </div>
      </div>
    </>
  );
}

/** The price she agreed to. It stays on the screen after she has answered the buyer. */
export function AcceptedOffer({counter}: {counter: Counter}) {
  const {result, rupees} = words.cost;
  return (
    <>
      <Ask line={words.counter.offered(counter)} size="title" />
      <div className="bb-rows bb-light">
        <div className="bb-result bb-offer" data-status="safe">
          <div>
            {counter.suggest !== counter.asks && <del><Text size="lg" color="inherit">{rupees(counter.asks)}</Text></del>}
            <Text display="block" size="3xl" weight="bold">{rupees(counter.suggest)}</Text>
          </div>
          <Words line={result(counter.profitAtSuggested)} weight="semibold" />
        </div>
      </div>
    </>
  );
}
