import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {story} from './data/story';
import {words} from './data/words';
import {Words} from './Words';

const {buyerAsks, resultPerKg, suggest, earnAtSuggested} = story.counter;

/** The buyer's low price with its loss beside it. When she accepts, the price changes in the same place. */
export function CounterOffer({isAccepted}: {isAccepted?: boolean}) {
  const {asks, offered, suggest: suggestWords, why} = words.counter;
  return (
    <div className="bb-lines">
      <Words line={isAccepted ? offered : asks} size="lg" weight="semibold" />
      {isAccepted ? (
        <div className="bb-result bb-ask">
          <div>
            <del><Text color="secondary" size="lg">{`₹${buyerAsks}`}</Text></del>
            <div className="bb-enter">
              <Text size="3xl" weight="bold">{`₹${suggest}`}</Text>
            </div>
          </div>
          <Words line={words.cost.result(earnAtSuggested)} weight="semibold" />
        </div>
      ) : (
        <>
          <div className="bb-loss bb-ask">
            <Text size="3xl" weight="bold">{`₹${buyerAsks}`}</Text>
            <Icon icon="warning" size="lg" />
            <Words line={words.cost.result(resultPerKg)} weight="semibold" />
          </div>
          <div>
            <Words line={suggestWords} size="xl" weight="bold" />
            <Words line={why} />
          </div>
        </>
      )}
    </div>
  );
}
