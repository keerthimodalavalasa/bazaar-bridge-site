// What each step looks like: what it says, and the buttons under it. One step fills the page.
import {Buyers} from './Buyers';
import {CostCheck, CounterOffer, HerCosts} from './CostCheck';
import {makerOf, type Maker} from './data/makers';
import {words} from './data/words';
import {endOf} from './ending';
import {betterPrice, dealAt, saleAt, type FlowEvent, type Moment} from './flow';
import {GroupOrder} from './GroupOrder';
import {sampleOffer} from './logic/deal';
import {nextQuestion, unitOf, type Details} from './logic/note';
import {stepFor} from './logic/price';
import {ownPicture, pictures} from './pictures';
import {QuotePaper} from './QuotePaper';
import {SampleNote} from './SampleNote';
import {SoundBars} from './SoundBars';
import {Stepper} from './Stepper';
import {Action, Ask, Note, Words} from './Words';

type Send = (event: FlowEvent) => void;
type ViewProps = {
  moment: Moment;
  /** The step before this one */
  before?: Moment;
  /** The maker this page was opened for */
  maker?: Maker;
  /** Missing while the microphone takes a new note */
  send?: Send;
};

const pictureOf = (maker?: Maker) => (maker ? pictures[maker.id] : ownPicture);
const Big = ({maker, isSmall}: {maker?: Maker; isSmall?: boolean}) => (
  <img className={isSmall ? 'bb-big bb-big-end' : 'bb-big'} src={pictureOf(maker).big} width="880" height="880" alt="" />
);

/** One question about her costs or an offer. After an answer that wasn't clear it comes again, with an example. */
function AskAmount({asked, costs, isUnclear, said, note}: Moment) {
  const product = note?.details.product;
  if (!asked || !product) return null;
  const {hint, example} = words.ask.asks[asked];
  return (
    <>
      {isUnclear && <Words line={words.ask.notClear} size="lg" />}
      {(costs?.make !== undefined || costs?.minutes !== undefined) && asked !== 'offer' && (
        <div className="bb-panel bb-padded bb-lines">
          {costs.make !== undefined && <Words line={words.ask.made(costs.make)} size="lg" weight="semibold" />}
          {costs.minutes !== undefined && <Words line={words.ask.took(costs.minutes)} size="lg" weight="semibold" />}
        </div>
      )}
      <Ask line={words.ask.question(asked, product)} />
      <Words line={isUnclear ? example : hint} size="lg" />
      {said && <Note line={words.listening.heard(said)} />}
    </>
  );
}

/** How much one tap changes the amount for a week: 1 kilo, or 50 of 600 cups */
const weekStep = ({product, perWeek}: Details) => (unitOf(product).lot === 100 ? 50 : perWeek >= 100 ? 10 : 1);

function ReadBack({moment, send}: {moment: Moment; send?: Send}) {
  const {note} = moment;
  const sale = saleAt(moment);
  if (!note || !sale) return null;
  const {product, perWeek, price} = sale.details;
  const {title, inAWeek, price: priceFor, amount, sample} = words.readback;
  const set = (field: 'perWeek' | 'price') => send && ((value: number) => send({type: 'set', field, value}));
  return (
    <>
      <Ask line={title} />
      <div className="bb-panel">
        <div className="bb-stepper">
          <Words line={product} size="2xl" weight="semibold" />
          <img src={pictureOf(makerOf(note)).small} width="84" height="84" alt="" />
        </div>
        <Stepper line={inAWeek} shown={amount(product, perWeek).hi.split(' ')[0]} value={perWeek} step={weekStep(sale.details)} onSet={set('perWeek')} />
        <Stepper line={priceFor(product)} shown={words.rupees(price)} value={price} step={stepFor(price)} onSet={set('price')} />
      </div>
      <Note line={note.isSample ? sample : words.listening.heard(note.said)} />
    </>
  );
}

/** The end of a story, and what she gets out of it */
function Done({moment, before, maker}: ViewProps) {
  const {line, deal} = endOf(moment, before);
  const {earns, time, notSent} = words.done;
  return (
    <>
      <Big maker={maker} isSmall />
      <Ask line={line} />
      {deal && (
        <div>
          <Words line={earns(deal)} size="2xl" weight="bold" />
          <Words line={time(deal)} size="lg" />
        </div>
      )}
      <Note line={notSent} />
    </>
  );
}

export function MomentView({moment, before, maker, send}: ViewProps) {
  const {note} = moment;
  const deal = dealAt(moment);
  const sample = makerOf(note);
  switch (moment.step) {
    case 'start':
      return (
        <>
          <Big maker={maker} />
          <Ask line={words.start.show} />
        </>
      );

    case 'sample':
      return sample && <SampleNote maker={sample} onEnd={() => send?.({type: 'confirm'})} />;

    case 'readback':
      return <ReadBack moment={moment} send={send} />;

    case 'unclear':
      return (
        <>
          <Ask line={words.questions[nextQuestion(note?.details ?? {}) ?? 'product']} />
          {note?.said && <Note line={words.listening.heard(note.said)} />}
        </>
      );

    case 'ask':
      return <AskAmount {...moment} />;

    case 'costs':
      return deal && <HerCosts deal={deal} moment={moment} send={send} />;

    case 'cost':
      return deal && <CostCheck deal={deal} moment={moment} send={send} />;

    case 'buyers':
      if (!deal) return null;
      return (
        <>
          <Ask line={words.buyers.show(deal.matches.length)} />
          <Buyers deal={deal} onChoose={send && ((buyer) => send({type: 'choose', buyer}))} />
        </>
      );

    case 'quote':
      if (!deal) return null;
      if (moment.quoteText) return <QuotePaper deal={deal} text={moment.quoteText} maker={sample} />;
      return (
        <>
          <Ask line={words.quote.writing} />
          <SoundBars recording={null} count={9} />
        </>
      );

    case 'done':
      return <Done moment={moment} before={before} maker={sample} />;

    case 'group':
      return deal?.group && <GroupOrder group={deal.group} product={deal.details.product} />;

    case 'counter':
      return deal?.counter && <CounterOffer deal={deal} moment={moment} counter={deal.counter} send={send} />;

    default:
      return null;
  }
}

type ButtonProps = {
  moment: Moment;
  /** What the main button does now */
  main?: FlowEvent;
  send: Send;
  onSpeak: () => void;
  /** Opens the landing page from its top */
  onMakers: () => void;
};

/** The buttons of one step, the main one first */
export function MomentButtons({moment, main, send, onSpeak, onMakers}: ButtonProps) {
  const deal = dealAt(moment);
  const otherMaker = <Action line={words.done.another} href="#" onClick={onMakers} />;
  switch (moment.step) {
    case 'sample':
      return <Action line={words.sample.goOn} variant="primary" onClick={() => send({type: 'confirm'})} />;

    case 'readback':
      return (
        <>
          <Action line={words.readback.yes} variant="primary" onClick={() => send({type: 'confirm'})} />
          {!moment.note?.isSample && <Action line={words.readback.again} onClick={onSpeak} />}
        </>
      );

    case 'ask': {
      if (moment.asked === 'deliver') {
        return <Action line={words.ask.noCost} variant="primary" onClick={() => send({type: 'answer', amount: 0})} />;
      }
      if (moment.asked === 'time') {
        return [30, 60, 120].map((minutes) => (
          <Action key={minutes} line={words.clock(minutes)} onClick={() => send({type: 'answer', amount: minutes})} />
        ));
      }
      if (moment.asked !== 'offer') return null;
      const sample = sampleOffer(moment.note?.details.price ?? 0);
      return (
        <>
          <Action line={words.ask.sampleOffer(sample)} variant="primary" onClick={() => send({type: 'answer', amount: sample})} />
          <Action line={words.group.notNow} onClick={() => send({type: 'notNow'})} />
        </>
      );
    }

    case 'costs':
      return (
        <>
          <Action line={words.costs.next} variant="primary" onClick={() => send({type: 'confirm'})} />
          {!moment.costs?.isSample && <Action line={words.costs.again} onClick={() => send({type: 'changeCosts'})} />}
        </>
      );

    case 'cost': {
      const price = betterPrice(moment);
      return (
        <>
          {price !== undefined && (
            <Action line={words.cost.usePrice(price)} variant="primary" onClick={() => send({type: 'usePrice'})} />
          )}
          {main?.type === 'showBuyers' && (
            <Action line={words.cost.findBuyers} variant="primary" onClick={() => send({type: 'showBuyers'})} />
          )}
          <Action line={words.costs.change} onClick={() => send({type: 'changeCosts'})} />
          {main?.type === 'changeCosts' && otherMaker}
        </>
      );
    }

    case 'buyers':
      return <Action line={words.buyers.changePrice} onClick={() => send({type: 'changePrice'})} />;

    case 'quote':
      return (
        <Action line={words.quote.send} variant="primary" isDisabled={!moment.quoteText} onClick={() => send({type: 'send'})} />
      );

    case 'done':
      return (
        <>
          {main && (
            <Action
              line={main.type === 'biggerOrder' ? words.done.bigger : words.done.lower}
              variant="primary"
              onClick={() => send(main)}
            />
          )}
          {otherMaker}
        </>
      );

    case 'group':
      return (
        <>
          <Action line={words.group.join} variant="primary" onClick={() => send({type: 'join'})} />
          <Action line={words.group.notNow} onClick={() => send({type: 'notNow'})} />
        </>
      );

    case 'counter':
      if (!deal?.counter) return null;
      return (
        <>
          <Action line={words.counter.offer(deal.counter)} variant="primary" onClick={() => send({type: 'offer'})} />
          <Action line={words.counter.noThanks} onClick={() => send({type: 'noThanks'})} />
        </>
      );

    default:
      return null;
  }
}
