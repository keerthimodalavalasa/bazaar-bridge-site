import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import type {BuyerId} from './data/story';
import {words} from './data/words';
import type {Match} from './logic/deal';
import {Words} from './Words';

function BuyerDetails({buyer, isBest}: {buyer: Match; isBest: boolean}) {
  const {best, name, needs, reason, pays} = words.buyers;
  return (
    <div className="bb-buyer">
      <div>
        {isBest && <Badge variant="green" label={<><span lang="hi">{best.hi}</span> {best.en}</>} />}
        <Words line={name(buyer)} size="xl" weight="semibold" />
      </div>
      <div className="bb-pays">
        <Words line={pays(buyer)} size="xl" weight="bold" />
      </div>
      <div className="bb-wide">
        <Words line={needs(buyer)} />
      </div>
      <div className="bb-wide">
        <Words line={reason(buyer)} />
      </div>
    </div>
  );
}

/** Up to three buyers, one under another, best first. She taps the one she likes. */
export function Buyers({matches, onChoose}: {matches: Match[]; onChoose?: (id: BuyerId) => void}) {
  const {name, needs, pays} = words.buyers;
  return (
    <div className="bb-buyers bb-light">
      {matches.map((buyer, i) => (
        <div key={buyer.id} className="bb-enter">
          {onChoose ? (
            <ClickableCard
              padding={4}
              label={[name(buyer), needs(buyer), pays(buyer)].map((line) => line.hi).join(', ')}
              onClick={() => onChoose(buyer.id)}>
              <BuyerDetails buyer={buyer} isBest={i === 0} />
            </ClickableCard>
          ) : (
            <Card padding={4}>
              <BuyerDetails buyer={buyer} isBest={i === 0} />
            </Card>
          )}
        </div>
      ))}
    </div>
  );
}
