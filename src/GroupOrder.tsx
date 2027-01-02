import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import type {Group} from './logic/deal';
import type {Product} from './logic/note';
import {Ask, Note, Words} from './Words';

/** One big order, shared with other makers. Her part comes first. */
export function GroupOrder({group, product}: {group: Group; product: Product}) {
  const {wants, why, share, total, person, part} = words.group;
  return (
    <>
      <Ask line={wants(product, group)} />
      <div className="bb-panel bb-padded bb-lines">
        <Words line={why(product, group)} size="lg" />
        <ul className="bb-split">
          {group.split.map(({id, amount}) => (
            <li key={id} style={{flexGrow: amount}}>
              <div className="bb-part"><Text weight="bold">{part(amount)}</Text></div>
              <Words line={person(id)} />
            </li>
          ))}
        </ul>
        <Words line={share(product, group)} size="xl" weight="bold" />
      </div>
      <Note line={total(group)} />
    </>
  );
}
