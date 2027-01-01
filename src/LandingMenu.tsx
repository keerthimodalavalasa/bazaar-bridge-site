import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';

const {name, menu, how, no, real} = words.landing;
const links = [
  ['#how', how.title],
  ['#no', no.title],
  ['#real', real.title],
];

/** The bar grows down to show its links, and closes after a tap */
export function LandingMenu() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <header className="bb-bar" onKeyDown={(event) => event.key === 'Escape' && setIsOpen(false)}>
      <div className="bb-bar-panel">
        <div className="bb-bar-row">
          <span className="bb-logo">
            <img src="/favicon.svg" alt="" width="32" height="32" />
            <Text weight="bold">{name}</Text>
          </span>
          <Button
            label={menu}
            variant="ghost"
            size="lg"
            aria-expanded={isOpen}
            aria-controls="bb-menu"
            onClick={() => setIsOpen(!isOpen)}
          />
        </div>
        <nav id="bb-menu" aria-label={menu} hidden={!isOpen}>
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="bb-enter" onClick={() => setIsOpen(false)}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
