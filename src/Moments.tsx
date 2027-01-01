// What each moment of the chat looks like. Only the newest one has buttons.
import {useEffect, useRef, type ReactNode, type Ref} from 'react';
import {ChatMessage, ChatMessageBubble} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import {Buyers} from './Buyers';
import {CostCheck} from './CostCheck';
import {CounterOffer} from './CounterOffer';
import {betterPrice, buyerPays, dealAt, type FlowEvent, type Moment} from './flow';
import {GroupOrder} from './GroupOrder';
import type {Counter} from './logic/deal';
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
  /** She wants to give another price */
  onAnother: () => void;
  wantsAnother: boolean;
  onOpenQuote: () => Promise<void>;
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

type CounterProps = Pick<Props, 'send' | 'onAnother' | 'wantsAnother'> & {counter: Counter};

function CounterButtons({counter, send, onAnother, wantsAnother}: CounterProps) {
  const lastRow = useRef<HTMLDivElement>(null);
  const {offer, another, onlyThis, noThanks} = words.counter;

  // The new line pushes the buttons down, so keep them in view
  useEffect(() => {
    if (wantsAnother) lastRow.current?.scrollIntoView({block: 'nearest'});
  }, [wantsAnother]);

  return (
    <>
      <div role="status">{wantsAnother && <Words line={onlyThis(counter)} weight="semibold" />}</div>
      <Action line={offer(counter)} variant="primary" onClick={() => send({type: 'offer'})} />
      <div className="bb-pair bb-last-row" ref={lastRow}>
        <Action line={another} onClick={onAnother} />
        <Action line={noThanks} onClick={() => send({type: 'noThanks'})} />
      </div>
    </>
  );
}

export function MomentView(props: Props) {
  const {moment, isNewest, main, send, onSpeak, onPlay, onAnother, wantsAnother, onOpenQuote, quoteFailed, quoteButtonRef} = props;
  const {note} = moment;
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
      if (!note || !deal) return null;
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
            <Words line={deal.details.product} size="xl" weight="semibold" />
            <Words line={words.readback.quantity(deal.details.kgPerWeek)} size="xl" weight="semibold" />
            <Words line={words.readback.price(deal.details.pricePerKg)} size="3xl" weight="bold" />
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
      if (!deal) return null;
      return (
        <ChatMessage sender="assistant">
          <ChatMessageBubble variant="ghost" width="100%">
            <Words line={words.card.say} size="lg" weight="semibold" />
          </ChatMessageBubble>
          <ProductCard {...deal.details} />
          {isNewest && (
            <div className="bb-buttons">
              <Action line={words.card.find} variant="primary" onClick={() => send({type: 'showBuyers'})} />
            </div>
          )}
        </ChatMessage>
      );

    case 'buyers':
      if (!deal) return null;
      if (deal.matches.length === 0) {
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
            <Words line={words.buyers.none(deal)} size="lg" weight="semibold" />
          </Message>
        );
      }
      return (
        <ChatMessage sender="assistant">
          <div className="bb-enter">
            <ChatMessageBubble variant="ghost" width="100%">
              <Words line={words.buyers.show(deal.matches.length)} size="lg" weight="semibold" />
            </ChatMessageBubble>
          </div>
          <Buyers matches={deal.matches} onChoose={isNewest ? (buyer) => send({type: 'choose', buyer}) : undefined} />
        </ChatMessage>
      );

    case 'cost':
      if (!deal) return null;
      return (
        <Message
          buttons={
            isNewest && newPrice !== undefined ? (
              <Action
                line={buyerPays(moment, newPrice) ? words.cost.usePrice(newPrice) : words.cost.payers(newPrice)}
                variant="primary"
                onClick={() => send({type: 'usePrice'})}
              />
            ) : isNewest && (
              <>
                <Action line={words.cost.makeQuote} variant="primary" clickAction={onOpenQuote} ref={quoteButtonRef} />
                {quoteFailed && (
                  <div className="bb-loss" role="alert">
                    <Icon icon="warning" size="lg" />
                    <Words line={words.quote.noInternet} weight="semibold" />
                  </div>
                )}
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

    case 'counter':
      if (!deal) return null;
      return (
        <Message buttons={isNewest && <CounterButtons counter={deal.counter} send={send} onAnother={onAnother} wantsAnother={wantsAnother} />}>
          <CounterOffer deal={deal} isAccepted={moment.isAccepted} />
        </Message>
      );

    default:
      return null;
  }
}
