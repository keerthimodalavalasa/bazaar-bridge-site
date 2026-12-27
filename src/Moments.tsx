// What each moment of the chat looks like. Only the newest one has buttons.
import type {ReactNode} from 'react';
import {ChatMessage, ChatMessageBubble} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import {Buyers} from './Buyers';
import type {FlowEvent, Moment} from './flow';
import {ProductCard} from './ProductCard';
import {Action, Note, Words} from './Words';

type Props = {
  moment: Moment;
  isNewest: boolean;
  send: (event: FlowEvent) => void;
  onSpeak: () => void;
  onPlay: () => void;
};

function Message({children, buttons}: {children: ReactNode; buttons?: ReactNode}) {
  return (
    <ChatMessage sender="assistant">
      <ChatMessageBubble width="100%">{children}</ChatMessageBubble>
      {buttons && <div className="bb-buttons">{buttons}</div>}
    </ChatMessage>
  );
}

export function MomentView({moment, isNewest, send, onSpeak, onPlay}: Props) {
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
            <Words line={words.readback.product} size="xl" weight="semibold" />
            <Words line={words.readback.quantity} size="xl" weight="semibold" />
            <Words line={words.readback.price} size="3xl" weight="bold" />
            <Note line={words.readback.note} />
          </div>
        </Message>
      );

    case 'unclear':
      return (
        <Message>
          <Words line={words.unclear.say} size="lg" weight="semibold" />
        </Message>
      );

    case 'card':
      return (
        <ChatMessage sender="assistant">
          <ChatMessageBubble variant="ghost" width="100%">
            <Words line={words.card.say} size="lg" weight="semibold" />
          </ChatMessageBubble>
          <ProductCard />
          {isNewest && (
            <div className="bb-buttons">
              <Action line={words.card.find} variant="primary" onClick={() => send({type: 'showBuyers'})} />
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
        <Message>
          <Words line={words.cost.say} size="lg" weight="semibold" />
        </Message>
      );

    default:
      return null;
  }
}
