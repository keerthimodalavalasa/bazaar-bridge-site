import {makerOf} from './data/makers';
import {words, type Line} from './data/words';
import type {FlowEvent, Moment} from './flow';
import type {Counter, Deal} from './logic/deal';
import {stepFor, timeCost, type Costs, type PriceCheck} from './logic/price';
import {MoneyBars} from './MoneyBars';
import {PriceRuler} from './PriceRuler';
import {Stepper} from './Stepper';
import {Ask, Note, Words} from './Words';

type Send = ((event: FlowEvent) => void) | undefined;
type Props = {deal: Deal; moment: Moment; send: Send};

/** What the money for making goes to. Only a sample maker has told us more than "materials". */
const makingOf = ({note}: Moment): Line => makerOf(note)?.making ?? words.costs.names.make;

/** What she earns or loses, in one sentence, and what to do about it. A loss is red, and the sum under it has a warning sign. */
function Verdict({status, line, more}: {status: PriceCheck['status']; line: Line; more: Line}) {
  return (
    <div className="bb-verdict" data-status={status}>
      <Ask line={line} />
      <Words line={more} size="xl" weight="semibold" />
    </div>
  );
}

/** Both sides of the sum under each other, so that she sees why */
function Money({price, costs, check, making, more}: {price: number; costs: Costs; check: PriceCheck; making: Line; more?: Line}) {
  const {gets, spends, loses, keeps} = words.cost;
  const {names} = words.costs;
  const clock = words.clock(costs.minutes);
  return (
    <div className="bb-panel bb-padded">
      <MoneyBars
        price={price}
        costs={costs}
        check={check}
        labels={{
          gets: <Words line={gets} weight="semibold" />,
          spends: <Words line={spends} weight="semibold" />,
          make: <Words line={making} />,
          time: <Words line={{hi: `${names.time.hi}, ${clock.hi}`, en: `${names.time.en}, ${clock.en}`}} />,
          deliver: <Words line={names.deliver} />,
          loses: <Words line={loses} weight="semibold" />,
          earns: <Words line={keeps} weight="semibold" />,
        }}
      />
      {more && <div className="bb-hand"><Words line={more} /></div>}
    </div>
  );
}

/** Her costs, read back before anything is worked out from them. She can correct each number. */
export function HerCosts({deal, moment, send}: Props) {
  const {costs, check, details: {product, price}} = deal;
  const {names, title, total, rate, timeIs, sample, suggested} = words.costs;
  const set = (field: 'make' | 'minutes' | 'rate' | 'deliver') => send && ((value: number) => send({type: 'set', field, value}));
  const money = stepFor(price);
  const minutes = words.clock(costs.minutes).en.replace(' h', 'h').replace(' min', 'm');
  return (
    <>
      <Ask line={title(product)} />
      <div className="bb-panel">
        <Stepper line={makingOf(moment)} shown={words.rupees(costs.make)} value={costs.make} step={money} onSet={set('make')} />
        <Stepper line={timeIs(timeCost(costs))} shown={minutes} value={costs.minutes} step={costs.minutes >= 30 ? 15 : 1} onSet={set('minutes')} />
        <Stepper line={rate} shown={words.rupees(costs.rate)} value={costs.rate} step={5} onSet={set('rate')} />
        <Stepper line={names.deliver} shown={words.rupees(costs.deliver)} value={costs.deliver} step={money} onSet={set('deliver')} />
        <div className="bb-stepper bb-total">
          <Words line={total} size="lg" />
          <strong>{words.rupees(check.cost)}</strong>
        </div>
      </div>
      {costs.isSample ? <Note line={sample} /> : <Note line={suggested} />}
    </>
  );
}

/** What her price means. The sums are done in src/logic. */
export function CostCheck({deal, moment, send}: Props) {
  const {check, costs, details: {product, price}} = deal;
  const {result, advice, handPay, tryPrice, safe} = words.cost;
  const line = tryPrice(product);
  return (
    <div className="bb-sides">
      <Verdict status={check.status} line={result(deal)} more={advice(deal)} />
      <Money price={price} costs={costs} check={check} making={makingOf(moment)} more={handPay(price, costs)} />
      {send && (
        <div className="bb-panel bb-padded">
          <PriceRuler
            label={line.hi}
            name={<Words line={line} />}
            safe={(from) => safe(from).en}
            price={price}
            costs={costs}
            onChange={(value) => send({type: 'set', field: 'price', value})}
          />
        </div>
      )}
    </div>
  );
}

/** The buyer's price with what it means for her, and the price to answer with */
export function CounterOffer({deal, moment, counter, send}: Props & {counter: Counter}) {
  const {costs, details: {product}} = deal;
  const {asks, answer, means, price} = words.counter;
  const {atAsked} = counter;
  return (
    <div className="bb-sides">
      <div>
        <Words line={asks(product, counter)} size="lg" weight="semibold" />
        <Verdict status={atAsked.status} line={means(product, counter)} more={answer(counter)} />
      </div>
      <Money price={counter.asks} costs={costs} check={atAsked} making={makingOf(moment)} />
      {send && (
        <div className="bb-panel bb-padded">
          <PriceRuler
            label={price.hi}
            name={<Words line={price} />}
            safe={(from) => words.cost.safe(from).en}
            price={counter.asks}
            costs={costs}
            onChange={(value) => send({type: 'set', field: 'offered', value})}
          />
        </div>
      )}
    </div>
  );
}
