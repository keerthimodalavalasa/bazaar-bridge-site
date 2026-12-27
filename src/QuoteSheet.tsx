import type {RefObject} from 'react';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import type {Buyer} from './data/story';
import {words} from './data/words';
import {Action, Words} from './Words';

type Props = {
  isOpen: boolean;
  buyer: Buyer;
  returnFocusRef: RefObject<HTMLElement | null>;
  onListen: () => void;
  onSend: () => void;
  onChange: () => void;
  onClose: () => void;
};

export function QuoteSheet({isOpen, buyer, returnFocusRef, onListen, onSend, onChange, onClose}: Props) {
  const {title, rows, price} = words.quote.forBuyer(buyer);
  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      label={title}
      height="hug"
      finalFocusRef={returnFocusRef}>
      <div className="bb-quote">
        <Heading level={2}>{title}</Heading>
        <dl className="bb-sums">
          {rows.map(([name, value]) => (
            <div key={name} className="bb-sum">
              <dt><Text color="secondary">{name}</Text></dt>
              <dd><Text weight="semibold">{value}</Text></dd>
            </div>
          ))}
          <div className="bb-sum">
            <dt><Text color="secondary">{price[0]}</Text></dt>
            <dd><Text size="xl" weight="bold">{price[1]}</Text></dd>
          </div>
        </dl>
        <Words line={words.quote.say(buyer.kgPerWeek)} weight="semibold" />
        <div className="bb-buttons">
          <Action line={words.quote.send} variant="primary" onClick={onSend} />
          <div className="bb-pair">
            <Action line={words.quote.listen} onClick={onListen} />
            <Action line={words.quote.change} onClick={onChange} />
          </div>
          <Action line={words.quote.close} variant="ghost" onClick={onClose} />
        </div>
      </div>
    </BottomSheet>
  );
}
