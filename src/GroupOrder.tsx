import {words} from './data/words';
import type {Group} from './logic/deal';
import {Note, Words} from './Words';

/** One big order, shared with other producers. Her part comes first. */
export function GroupOrder({group}: {group: Group}) {
  const {wants, why, share, total, person, kilos} = words.group;
  return (
    <div className="bb-lines">
      <Words line={wants(group)} size="lg" weight="semibold" />
      <Words line={why(group)} />
      <div className="bb-result">
        <Words line={share(group)} size="lg" weight="bold" />
        <Words line={words.cost.result(group.profitPerKg)} weight="semibold" />
      </div>
      <ul className="bb-split">
        {group.split.map(({id, kg}) => (
          <li key={id} style={{flexGrow: kg}}>
            <div className="bb-part">
              <Words line={kilos(kg)} weight="bold" />
            </div>
            <Words line={person(id)} />
          </li>
        ))}
      </ul>
      <Note line={total(group)} />
    </div>
  );
}
