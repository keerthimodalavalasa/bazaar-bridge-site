import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import type {BuyerId} from './data/story';
import {words} from './data/words';
import {earnsWith} from './flow';
import type {Deal} from './logic/deal';
import {Words} from './Words';

/** Up to three buyers, best first, with what she would earn from each. She taps the one she likes. */
export function Buyers({deal, onChoose}: {deal: Deal; onChoose?: (id: BuyerId) => void}) {
  const {name, needs, earns} = words.buyers;
  const {product} = deal.details;
  return (
    <div className="bb-buyers">
      {deal.matches.map((buyer) => {
        const money = earns(earnsWith(deal, buyer.id));
        return (
          <div key={buyer.id} className="bb-enter">
            <ClickableCard
              padding={4}
              isDisabled={!onChoose}
              label={[name(buyer), needs(product, buyer), {hi: `हफ़्ते में ${money.hi} कमाई`}].map(({hi}) => hi).join(', ')}
              onClick={() => onChoose?.(buyer.id)}>
              <div className="bb-buyer">
                <div>
                  <Words line={name(buyer)} size="xl" weight="semibold" />
                  <Words line={needs(product, buyer)} />
                </div>
                <div className="bb-earns">
                  <Words line={money} size="2xl" weight="bold" />
                </div>
              </div>
            </ClickableCard>
          </div>
        );
      })}
    </div>
  );
}
