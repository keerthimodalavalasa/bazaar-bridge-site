import {Text} from '@astryxdesign/core/Text';
import type {Maker} from './data/makers';
import {words} from './data/words';
import type {Deal} from './logic/deal';
import type {QuoteText} from './logic/quote';
import {Note, Words} from './Words';

/** The quote as the buyer gets it, and under it the same message in her language */
export function QuotePaper({deal, text, maker}: {deal: Deal; text: QuoteText; maker?: Maker}) {
  const {title, from, product, quantity, price} = words.quote.forBuyer(deal, maker);
  const message = words.quote.message(deal, text);
  return (
    <div className="bb-sides">
      <article className="bb-paper">
        <h2>{title}</h2>
        <p>{message.en}</p>
        <p className="bb-paper-price">{price}</p>
        <p>{product}, {quantity}</p>
        {from && <p className="bb-paper-from">{from}</p>}
      </article>
      <div className="bb-panel bb-padded bb-lines">
        <Words line={words.quote.inHindi} weight="semibold" />
        <Text as="p" display="block" size="lg"><span lang="hi">{message.hi}</span></Text>
        <Note line={text.isStandard ? words.quote.byUs : words.quote.byAi} />
      </div>
    </div>
  );
}
