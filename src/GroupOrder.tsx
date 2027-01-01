import {Text} from '@astryxdesign/core/Text';
import {Result} from './CostCheck';
import {words} from './data/words';
import type {Group} from './logic/deal';
import {Ask, Note, Words} from './Words';

/** One big order, shared with other producers. Her part comes first. */
export function GroupOrder({group}: {group: Group}) {
  const {wants, why, share, total, person, kilos} = words.group;
  return (
    <>
      <Ask line={wants(group)} size="title" />
      <div className="bb-rows bb-light">
        <div className="bb-lines bb-padded">
          <Words line={why(group)} />
          <ul className="bb-split">
            {group.split.map(({id, kg}) => (
              <li key={id} style={{flexGrow: kg}}>
                <div className="bb-part">
                  <Text weight="bold"><span lang="hi">{kilos(kg).hi}</span></Text>
                </div>
                <Words line={person(id)} />
              </li>
            ))}
          </ul>
        </div>
        <Result status="safe" line={share(group)} more={words.cost.result(group.profitPerKg)} />
      </div>
      <Note line={total(group)} />
    </>
  );
}
