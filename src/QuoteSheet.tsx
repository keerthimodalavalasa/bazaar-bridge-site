import type {ReactNode, RefObject} from 'react';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import type {Deal} from './logic/deal';
import type {QuoteText} from './logic/quote';
import {MicNote, MicRow, Stuck, stuckLine} from './MicRow';
import type {VoiceNote} from './useVoiceNote';
import {Action, Note, Words} from './Words';

type Props = {
  isOpen: boolean;
  deal: Deal;
  text: QuoteText;
  returnFocusRef: RefObject<HTMLElement | null>;
  onListen: () => void;
  onSend: () => void;
  onChange: () => void;
  onClose: () => void;
  voice: VoiceNote;
  onTapMic: () => void;
  onCancelSpeaking: () => void;
  /** Shown when her words weren't clear */
  unsure: ReactNode;
};

export function QuoteSheet(props: Props) {
  const {isOpen, deal, text, returnFocusRef, onListen, onSend, onChange, onClose, voice, onTapMic, onCancelSpeaking, unsure} = props;
  const {title, from, product, quantity, price} = words.quote.forBuyer(deal);
  const message = words.quote.message(deal, text);
  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      label={title}
      height="hug"
      finalFocusRef={returnFocusRef}>
      <div className="bb-quote">
        <Heading level={2}>{title}</Heading>
        <Text as="p" display="block">{message.en}</Text>
        <Text as="p" display="block" weight="semibold">{from}</Text>
        <div className="bb-sum bb-total">
          <Text weight="semibold">{product}, {quantity}</Text>
          <Text size="xl" weight="bold">{price}</Text>
        </div>
        <div className="bb-result bb-lines">
          <Words line={words.quote.inHindi} weight="semibold" />
          <Text as="p" display="block" size="lg"><span lang="hi">{message.hi}</span></Text>
          <Note line={text.isStandard ? words.quote.byUs : words.quote.byAi} />
        </div>
        <div className="bb-buttons">
          <Action line={words.quote.send} variant="primary" onClick={onSend} />
          <div className="bb-pair">
            <Action line={words.quote.listen} onClick={onListen} />
            <Action line={words.quote.change} onClick={onChange} />
          </div>
        </div>
        {/* It stays at the bottom of the sheet, so the microphone is in reach on a small phone too */}
        <div className="bb-quote-mic">
          {unsure}
          {voice.phase === 'stuck' && <Stuck voice={voice} line={stuckLine(voice, false)} />}
          <div className="bb-center">
            <MicNote voice={voice} />
          </div>
          <MicRow
            voice={voice}
            onTap={onTapMic}
            onCancel={onCancelSpeaking}
            left={<Action line={words.quote.close} variant="ghost" onClick={onClose} />}
          />
        </div>
      </div>
    </BottomSheet>
  );
}
