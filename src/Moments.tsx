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
import {story} from './data/story';
import type {FlowEvent, Moment} from './flow';
import {GroupOrder} from './GroupOrder';
import {isComplete, nextQuestion} from './logic/note';
import {ProductCard} from './ProductCard';
import {Action, Note, Words} from './Words';

type Props = {
  moment: Moment;
  isNewest: boolean;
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

function CounterButtons({send, onAnother, wantsAnother}: Pick<Props, 'send' | 'onAnother' | 'wantsAnother'>) {
  const lastRow = useRef<HTMLDivElement>(null);
  const {offer, another, onlyThis, noThanks} = words.counter;

  // The new line pushes the buttons down, so keep them in view
  useEffect(() => {
    if (wantsAnother) lastRow.current?.scrollIntoView({block: 'nearest'});
  }, [wantsAnother]);

  return (
    <>
      <div role="status">{wantsAnother && <Words line={onlyThis} weight="semibold" />}</div>
      <Action line={offer} variant="primary" onClick={() => send({type: 'offer'})} />
      <div className="bb-pair bb-last-row" ref={lastRow}>
        <Action line={another} onClick={onAnother} />
        <Action line={noThanks} onClick={() => send({type: 'noThanks'})} />
      </div>
    </>
  );
}

export function MomentView(props: Props) {
  const {moment, isNewest, send, onSpeak, onPlay, onAnother, wantsAnother, onOpenQuote, quoteFailed, quoteButtonRef} = props;
  const {note} = moment;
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
      if (!note || !isComplete(note.details)) return null;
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
            <Words line={note.details.product} size="xl" weight="semibold" />
            <Words line={words.readback.quantity(note.details.kgPerWeek)} size="xl" weight="semibold" />
            <Words line={words.readback.price(note.details.pricePerKg)} size="3xl" weight="bold" />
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
      if (!note || !isComplete(note.details)) return null;
      return (
        <ChatMessage sender="assistant">
          <ChatMessageBubble variant="ghost" width="100%">
            <Words line={words.card.say} size="lg" weight="semibold" />
          </ChatMessageBubble>
          <ProductCard {...note.details} />
          {isNewest && (
            <div className="bb-buttons">
              <Action line={words.card.find} variant="primary" onClick={() => send({type: 'showBuyers'})} />
              {!note.isSample && <Note line={words.card.sampleNext} />}
            </div>
          )}
        </ChatMessage>
      );

    case 'buyers':
      return (
        <ChatMessage sender="assistant">
          <div className="bb-enter">
            <ChatMessageBubble variant="ghost" width="100%">
              <Words line={words.buyers.show} size="lg" weight="semibold" />
            </ChatMessageBubble>
          </div>
          <Buyers onChoose={isNewest ? (buyer) => send({type: 'choose', buyer}) : undefined} />
        </ChatMessage>
      );

    case 'cost':
      return (
        <Message
          buttons={
            isNewest && (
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
          <CostCheck price={story.seller.pricePerKg} result={story.costs.profitPerKg} />
        </Message>
      );

    case 'done':
      return (
        <Message
          buttons={
            isNewest && (
              <Action line={words.done.bigger} variant="primary" onClick={() => send({type: 'biggerOrder'})} />
            )
          }>
          <Words line={words.done.show} size="lg" weight="semibold" />
        </Message>
      );

    case 'group':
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
          <GroupOrder />
        </Message>
      );

    case 'counter':
      return (
        <Message buttons={isNewest && <CounterButtons send={send} onAnother={onAnother} wantsAnother={wantsAnother} />}>
          <CounterOffer isAccepted={moment.isAccepted} />
        </Message>
      );

    default:
      return null;
  }
}
