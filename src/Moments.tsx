// What each step looks like: what it says, and the buttons under it. One step fills the page.
import {words} from './data/words';
import {Buyers} from './Buyers';
import {CostCheck, HerCosts} from './CostCheck';
import {AcceptedOffer, CounterOffer} from './CounterOffer';
import type {BuyerId} from './data/story';
import {betterPrice, buyerPays, dealAt, saleAt, type FlowEvent, type Moment} from './flow';
import {GroupOrder} from './GroupOrder';
import {sampleOffer} from './logic/deal';
import {nextQuestion} from './logic/note';
import jar from './pictures/jar-low.webp';
import {ProductCard} from './ProductCard';
import {QuotePaper} from './QuotePaper';
import {Action, Ask, Note, Words} from './Words';

type ViewProps = {
  moment: Moment;
  /** The step before this one */
  before?: Moment;
  /** Missing while the microphone takes a new note */
  onChoose?: (buyer: BuyerId) => void;
};

/** One question about money. After an answer that wasn't clear it comes again, with an example. */
function AskMoney({asked, costs, isUnclear, said}: Moment) {
  if (!asked) return null;
  const {question, hint, example} = words.ask[asked];
  return (
    <>
      {isUnclear && <Words line={words.ask.notClear} size="lg" />}
      {!isUnclear && asked === 'deliver' && costs?.makePerKg !== undefined && (
        <div className="bb-card bb-light"><Words line={words.ask.made(costs.makePerKg)} size="lg" weight="bold" /></div>
      )}
      <Ask line={question} />
      <Words line={isUnclear ? example : hint} size="lg" />
      {said && <Note line={words.listening.heard(said)} />}
    </>
  );
}

export function MomentView({moment, before, onChoose}: ViewProps) {
  const {note} = moment;
  const sale = saleAt(moment);
  const deal = dealAt(moment);
  switch (moment.step) {
    case 'start':
      return <Ask line={words.start.show} size="short" />;

    case 'readback':
      if (!note || !sale) return null;
      return (
        <>
          <div>
            {/* Only a pickle gets the picture of a pickle jar */}
            {sale.details.product.kind.endsWith('pickle') && (
              <img className="bb-jar-behind" src={jar} width="380" height="451" alt="" />
            )}
            <div className="bb-rows bb-light">
              <div className="bb-sum"><Words line={sale.details.product} size="2xl" weight="semibold" /></div>
              <div className="bb-sum"><Words line={words.readback.quantity(sale.details.kgPerWeek)} size="2xl" weight="semibold" /></div>
              <div className="bb-sum"><Words line={words.readback.price(sale.details.pricePerKg)} size="2xl" weight="bold" /></div>
            </div>
          </div>
          <Note line={note.isSample ? words.readback.sample : words.listening.heard(note.said)} />
        </>
      );

    case 'unclear':
      return (
        <>
          <Ask line={words.questions[nextQuestion(note?.details ?? {}) ?? 'product']} />
          {note?.said && <Note line={words.listening.heard(note.said)} />}
        </>
      );

    case 'card':
      if (!sale) return null;
      return (
        <>
          <Ask line={words.card.say} size="title" />
          <ProductCard {...sale.details} />
        </>
      );

    case 'buyers':
      if (!sale) return null;
      if (sale.matches.length === 0) return <Ask line={words.buyers.none(sale, deal?.check)} />;
      return (
        <>
          <Ask line={words.buyers.show(sale.matches.length)} size="title" />
          <Buyers matches={sale.matches} onChoose={onChoose} />
        </>
      );

    case 'ask':
      return <AskMoney {...moment} />;

    case 'costs':
      if (!deal) return null;
      return (
        <>
          <HerCosts costs={deal.costs} />
          {moment.said && <Note line={words.listening.heard(moment.said)} />}
        </>
      );

    case 'cost':
      return deal && <CostCheck deal={deal} />;

    case 'quote':
      return deal && moment.quoteText && <QuotePaper deal={deal} text={moment.quoteText} />;

    case 'done': {
      const accepted = before?.isAccepted ? dealAt(before)?.counter : undefined;
      if (!accepted) return <Ask line={words.done.show} />;
      return (
        <>
          <AcceptedOffer counter={accepted} />
          <Words line={words.done.show} size="lg" />
        </>
      );
    }

    case 'group':
      return deal?.group && <GroupOrder group={deal.group} />;

    case 'counter':
      return deal?.counter && <CounterOffer counter={deal.counter} check={deal.check} />;

    default:
      return null;
  }
}

type ButtonProps = {
  moment: Moment;
  /** What the main button does now */
  main?: FlowEvent;
  send: (event: FlowEvent) => void;
  onSpeak: () => void;
  onOpenQuote: () => void;
  /** The AI is writing the quote */
  isWriting: boolean;
};

/** The buttons of one step, the main one first */
export function MomentButtons({moment, main, send, onSpeak, onOpenQuote, isWriting}: ButtonProps) {
  const deal = dealAt(moment);
  const newPrice = betterPrice(moment);
  const again = <Action line={words.readback.again} onClick={onSpeak} />;
  switch (moment.step) {
    case 'readback':
      return (
        <>
          <Action line={words.readback.yes} variant="primary" onClick={() => send({type: 'confirm'})} />
          {again}
        </>
      );

    case 'card':
      return <Action line={words.card.find} variant="primary" onClick={() => send({type: 'showBuyers'})} />;

    case 'buyers':
      if (saleAt(moment)?.matches.length !== 0) return null;
      return (
        <>
          {newPrice !== undefined && (
            <Action line={words.cost.usePrice(newPrice)} variant="primary" onClick={() => send({type: 'usePrice'})} />
          )}
          {again}
        </>
      );

    case 'ask': {
      if (moment.asked === 'deliver') {
        return <Action line={words.ask.noCost} variant="primary" onClick={() => send({type: 'answer', perKg: 0})} />;
      }
      if (moment.asked !== 'offer') return null;
      const sample = sampleOffer(moment.note?.details.pricePerKg ?? 0);
      return (
        <>
          <Action line={words.ask.sampleOffer(sample)} variant="primary" onClick={() => send({type: 'answer', perKg: sample})} />
          <Action line={words.group.notNow} onClick={() => send({type: 'notNow'})} />
        </>
      );
    }

    case 'costs':
      return (
        <>
          <Action line={words.readback.yes} variant="primary" onClick={() => send({type: 'confirm'})} />
          <Action line={words.costs.change} onClick={() => send({type: 'changeCosts'})} />
        </>
      );

    case 'cost':
      return (
        <>
          {newPrice !== undefined && (
            <Action
              line={buyerPays(moment, newPrice) ? words.cost.usePrice(newPrice) : words.cost.payers(newPrice)}
              variant="primary"
              onClick={() => send({type: 'usePrice'})}
            />
          )}
          {deal?.check.status === 'safe' && (
            <Action
              line={isWriting ? words.quote.writing : words.cost.makeQuote}
              variant="primary"
              isLoading={isWriting}
              onClick={onOpenQuote}
            />
          )}
          <Action line={words.costs.change} onClick={() => send({type: 'changeCosts'})} />
        </>
      );

    case 'quote':
      return (
        <>
          <Action line={words.quote.send} variant="primary" onClick={() => send({type: 'send'})} />
          <Action line={words.quote.change} onClick={onSpeak} />
        </>
      );

    case 'done':
      if (!main) return null;
      return (
        <Action
          line={main.type === 'biggerOrder' ? words.done.bigger : words.done.lower}
          variant="primary"
          onClick={() => send(main)}
        />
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
          <Action line={words.counter.another} onClick={() => send({type: 'another'})} />
        </>
      );

    default:
      return null;
  }
}
