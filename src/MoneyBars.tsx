// Two bars of the same length: what she gets, and what she spends. The piece that is missing is her loss,
// and the piece that is left over is what she earns. The sums are done in src/logic.
import type {ReactNode} from 'react';
import {Icon} from '@astryxdesign/core/Icon';
import {words} from './data/words';
import type {Costs, PriceCheck} from './logic/price';

const {rupees} = words;

type Props = {
  price: number;
  costs: Costs;
  check: PriceCheck;
  labels: Record<'gets' | 'spends' | 'make' | 'time' | 'deliver' | 'loses' | 'earns', ReactNode>;
};

const Row = ({name, part, amount}: {name: ReactNode; part?: string; amount: number}) => (
  <div className={part ? 'bb-money-part' : 'bb-money-row'}>
    <dt>{part && <i data-part={part} aria-hidden="true" />}{name}</dt>
    <dd>{rupees(amount)}</dd>
  </div>
);

export function MoneyBars({price, costs, check, labels}: Props) {
  const {time, cost, profit} = check;
  const bar = (parts: [part: string, amount: number][]) => (
    <div className="bb-bar-line" aria-hidden="true">
      {parts.map(([part, amount]) => amount > 0 && <i key={part} data-part={part} style={{flexGrow: amount}} />)}
    </div>
  );
  return (
    <dl className="bb-money">
      <Row name={labels.gets} amount={price} />
      {bar([['gets', price], ['loss', -profit]])}
      <Row name={labels.spends} amount={cost} />
      {bar([['make', costs.make], ['time', time], ['deliver', costs.deliver], ['gets', profit]])}
      <Row part="make" name={labels.make} amount={costs.make} />
      <Row part="time" name={labels.time} amount={time} />
      <Row part="deliver" name={labels.deliver} amount={costs.deliver} />
      <div className="bb-money-row bb-money-end" data-loss={profit < 0 || undefined}>
        <dt>
          {profit < 0 ? <Icon icon="warning" size="lg" /> : <i data-part="gets" aria-hidden="true" />}
          {profit < 0 ? labels.loses : labels.earns}
        </dt>
        <dd>{rupees(Math.abs(profit))}</dd>
      </div>
    </dl>
  );
}
