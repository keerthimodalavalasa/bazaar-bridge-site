import {words} from './data/words';
import type {Deal} from './logic/deal';
import type {QuoteText} from './logic/quote';
import {Note, Words} from './Words';
import {Text} from '@astryxdesign/core/Text';

/** The quote as the buyer gets it, and under it the same message in her language */
export function QuotePaper({deal, text}: {deal: Deal; text: QuoteText}) {
  const {title, from, product, quantity, price} = words.quote.forBuyer(deal);
  const message = words.quote.message(deal, text);
  return (
    <>
      <div className="bb-paper bb-light">
        <p className="bb-paper-title">{title}</p>
        <p>{message.en}</p>
        <p className="bb-paper-price">{price}</p>
        <p>{product}, {quantity}</p>
        <p className="bb-paper-from">{from}</p>
      </div>
      <div className="bb-card bb-light bb-lines">
        <Words line={words.quote.inHindi} weight="semibold" />
        <Text as="p" display="block" size="lg"><span lang="hi">{message.hi}</span></Text>
        <Note line={text.isStandard ? words.quote.byUs : words.quote.byAi} />
      </div>
    </>
  );
}
