import {story} from './data/story';
import {words} from './data/words';
import {Note, Words} from './Words';

/** One 60 kg order, shared by three producers. Meena's part comes first. */
export function GroupOrder() {
  const {wants, why, share, checked, people, kilos} = words.group;
  return (
    <div className="bb-lines">
      <Words line={wants} size="lg" weight="semibold" />
      <Words line={why} />
      <div className="bb-result">
        <Words line={share} size="lg" weight="bold" />
        <Words line={words.cost.say} weight="semibold" />
        <Note line={checked} />
      </div>
      <ul className="bb-split">
        {story.groupOrder.split.map(({name, kg}, i) => (
          <li key={name} style={{flexGrow: kg}}>
            <div className="bb-part">
              <Words line={kilos(kg)} weight="bold" />
            </div>
            <Words line={people[i]} />
          </li>
        ))}
      </ul>
    </div>
  );
}
