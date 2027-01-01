// What each moment of the chat looks like. Only the newest one has buttons.
import type {ReactNode, Ref} from 'react';
import {ChatMessage, ChatMessageBubble} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import {Buyers} from './Buyers';
import {CostCheck, HerCosts} from './CostCheck';
import {CounterOffer} from './CounterOffer';
import {betterPrice, buyerPays, dealAt, saleAt, type FlowEvent, type Moment} from './flow';
import {GroupOrder} from './GroupOrder';
import {sampleOffer} from './logic/deal';
import {nextQuestion} from './logic/note';
import {ProductCard} from './ProductCard';
import {Action, Note, Words} from './Words';

type Props = {
  moment: Moment;
  isNewest: boolean;
  /** What the main button does now */
  main?: FlowEvent;
  send: (event: FlowEvent) => void;
  onSpeak: () => void;
  onPlay: () => void;
  onOpenQuote: () => void;
  /** The AI is writing the quote */
  isWriting: boolean;
  quoteFailed: boolean;
  quoteButtonRef: Ref<HTMLButtonElement>;
};

function Message({children, buttons}: {children: ReactNode; buttons?: ReactNode}) {
  return (
    <ChatMessage sender="assistant">
      <ChatMessageBubble width="100%">{children}</ChatMessageBubble>
      {buttons && <div className="bb-buttons">{buttons}</div>}
    </ChatMessage>
  );
}

/** One question about money. She answers by voice or by typing, and the clearest answers also have a button. */
function AskMoney({moment, isNewest, send, onPlay}: Pick<Props, 'moment' | 'isNewest' | 'send' | 'onPlay'>) {
  const {asked, costs, isUnclear, note, said} = moment;
  if (!asked) return null;
  const {question, hint, example} = words.ask[asked];
  const sample = sampleOffer(note?.details.pricePerKg ?? 0);
  const play = <Action line={words.readback.play} onClick={onPlay} />;
  return (
    <Message
      buttons={
        isNewest && (
          <>
            {asked === 'deliver' && <Action line={words.ask.noCost} onClick={() => send({type: 'answer', perKg: 0})} />}
            {asked === 'offer' ? (
              <>
                <Action line={words.ask.sampleOffer(sample)} onClick={() => send({type: 'answer', perKg: sample})} />
                <div className="bb-pair">
                  <Action line={words.group.notNow} onClick={() => send({type: 'notNow'})} />
                  {play}
                </div>
              </>
            ) : (
              play
            )}
          </>
        )
      }>
      <div className="bb-lines">
        {isUnclear && <Words line={words.ask.notClear} />}
        {!isUnclear && asked === 'deliver' && costs?.makePerKg !== undefined && (
          <Words line={words.ask.made(costs.makePerKg)} size="xl" weight="bold" />
        )}
        <Words line={question} size="lg" weight="semibold" />
        <Words line={isUnclear ? example : hint} />
        {said && <Note line={words.listening.heard(said)} />}
      </div>
    </Message>
  );
}

export function MomentView(props: Props) {
  const {moment, isNewest, main, send, onSpeak, onPlay, onOpenQuote, isWriting, quoteFailed, quoteButtonRef} = props;
  const {note} = moment;
  const sale = saleAt(moment);
  const deal = dealAt(moment);
  const newPrice = betterPrice(moment);
  switch (moment.step) {
    case 'start':
      return (
        <ChatMessage sender="assistant">
          <ChatMessageBubble variant="ghost" width="100%">
            <Heading level={1} textWrap="balance"><span lang="hi">{words.start.show.hi}</span></Heading>
            <Text as="p" color="secondary">{words.start.show.en}</Text>
          </ChatMessageBubble>
        </ChatMessage>
      );

    case 'readback':
      if (!note || !sale) return null;
      return (
        <Message
          buttons={
            isNewest && (
              <>
                <Action line={words.readback.yes} variant="primary" onClick={() => send({type: 'confirm'})} />
                <Action line={words.readback.again} onClick={onSpeak} />
                <Action line={words.readback.play} onClick={onPlay} />
              </>
            )
          }>
          <div className="bb-lines">
            <Words line={sale.details.product} size="xl" weight="semibold" />
            <Words line={words.readback.quantity(sale.details.kgPerWeek)} size="xl" weight="semibold" />
            <Words line={words.readback.price(sale.details.pricePerKg)} size="3xl" weight="bold" />
            <Note line={note.isSample ? words.readback.sample : words.listening.heard(note.said)} />
          </div>
        </Message>
      );

    case 'unclear':
      return (
        <Message>
          <div className="bb-lines">
            <Words line={words.questions[nextQuestion(note?.details ?? {}) ?? 'product']} size="lg" weight="semibold" />
            {note?.said && <Note line={words.listening.heard(note.said)} />}
          </div>
        </Message>
      );

    case 'card':
      if (!sale) return null;
      return (
        <ChatMessage sender="assistant">
          <ChatMessageBubble variant="ghost" width="100%">
            <Words line={words.card.say} size="lg" weight="semibold" />
          </ChatMessageBubble>
          <ProductCard {...sale.details} />
          {isNewest && (
            <div className="bb-buttons">
              <Action line={words.card.find} variant="primary" onClick={() => send({type: 'showBuyers'})} />
            </div>
          )}
        </ChatMessage>
      );

    case 'buyers':
      if (!sale) return null;
      if (sale.matches.length === 0) {
        return (
          <Message
            buttons={
              isNewest && (
                <>
                  {newPrice !== undefined && (
                    <Action line={words.cost.usePrice(newPrice)} variant="primary" onClick={() => send({type: 'usePrice'})} />
                  )}
                  <Action line={words.readback.again} onClick={onSpeak} />
                </>
              )
            }>
            <Words line={words.buyers.none(sale, deal?.check)} size="lg" weight="semibold" />
          </Message>
        );
      }
      return (
        <ChatMessage sender="assistant">
          <div className="bb-enter">
            <ChatMessageBubble variant="ghost" width="100%">
              <Words line={words.buyers.show(sale.matches.length)} size="lg" weight="semibold" />
            </ChatMessageBubble>
          </div>
          <Buyers matches={sale.matches} onChoose={isNewest ? (buyer) => send({type: 'choose', buyer}) : undefined} />
        </ChatMessage>
      );

    case 'ask':
      return <AskMoney moment={moment} isNewest={isNewest} send={send} onPlay={onPlay} />;

    case 'costs':
      if (!deal) return null;
      return (
        <Message
          buttons={
            isNewest && (
              <>
                <Action line={words.readback.yes} variant="primary" onClick={() => send({type: 'confirm'})} />
                <Action line={words.costs.change} onClick={() => send({type: 'changeCosts'})} />
                <Action line={words.readback.play} onClick={onPlay} />
              </>
            )
          }>
          <HerCosts costs={deal.costs} />
          {moment.said && <Note line={words.listening.heard(moment.said)} />}
        </Message>
      );

    case 'cost':
      if (!deal) return null;
      return (
        <Message
          buttons={
            isNewest && (
              <>
                {newPrice !== undefined && (
                  <Action
                    line={buyerPays(moment, newPrice) ? words.cost.usePrice(newPrice) : words.cost.payers(newPrice)}
                    variant="primary"
                    onClick={() => send({type: 'usePrice'})}
                  />
                )}
                {deal.check.status === 'safe' && (
                  <Action
                    line={isWriting ? words.quote.writing : words.cost.makeQuote}
                    variant="primary"
                    isLoading={isWriting}
                    onClick={onOpenQuote}
                    ref={quoteButtonRef}
                  />
                )}
                {quoteFailed && (
                  <div className="bb-loss" role="alert">
                    <Icon icon="warning" size="lg" />
                    <Words line={words.quote.noInternet} weight="semibold" />
                  </div>
                )}
                <Action line={words.costs.change} onClick={() => send({type: 'changeCosts'})} />
              </>
            )
          }>
          <CostCheck deal={deal} />
        </Message>
      );

    case 'done':
      return (
        <Message
          buttons={
            isNewest && main && (
              <Action
                line={main.type === 'biggerOrder' ? words.done.bigger : words.done.lower}
                variant="primary"
                onClick={() => send(main)}
              />
            )
          }>
          <Words line={words.done.show} size="lg" weight="semibold" />
        </Message>
      );

    case 'group':
      if (!deal?.group) return null;
      return (
        <Message
          buttons={
            isNewest && (
              <>
                <Action line={words.group.join} variant="primary" onClick={() => send({type: 'join'})} />
                <Action line={words.group.notNow} onClick={() => send({type: 'notNow'})} />
              </>
            )
          }>
          <GroupOrder group={deal.group} />
        </Message>
      );

    case 'counter': {
      if (!deal?.counter) return null;
      const {offer, another, noThanks} = words.counter;
      return (
        <Message
          buttons={
            isNewest && (
              <>
                <Action line={offer(deal.counter)} variant="primary" onClick={() => send({type: 'offer'})} />
                <div className="bb-pair">
                  <Action line={another} onClick={() => send({type: 'another'})} />
                  <Action line={noThanks} onClick={() => send({type: 'noThanks'})} />
                </div>
              </>
            )
          }>
          <CounterOffer counter={deal.counter} check={deal.check} isAccepted={moment.isAccepted} />
        </Message>
      );
    }

    default:
      return null;
  }
}
