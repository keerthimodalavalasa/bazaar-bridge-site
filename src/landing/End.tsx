import {useRef} from 'react';
import {Icon} from '@astryxdesign/core/Icon';
import {words} from '../data/words';
import hands from '../pictures/hands.webp';
import handsSmall from '../pictures/hands-s.webp';
import {Giant} from './Giant';
import {clamp, isCalm, move, useScroll} from './motion';

const {end, tryDemo, team, pictures} = words.landing;

/** The whole last screen is one link to the demo */
export function End() {
  const section = useRef<HTMLElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  useScroll(section, (scrolled, screen, {top}) => {
    if (isCalm()) return move(picture.current, '');
    const part = (scrolled - top + screen) / screen;
    if (part > 0) move(picture.current, `translate3d(0, ${(clamp(part) * 30 - 30).toFixed(1)}px, 0)`);
  });
  return (
    <section className="bb-end" ref={section}>
      <a className="bb-end-link" href="#demo" aria-label={tryDemo}>
        <Giant text={end.left} side="left" />
        <Giant text={end.right} side="right" />
        <span className="bb-arch">
          <img
            src={hands}
            srcSet={`${handsSmall} 600w, ${hands} 900w`}
            sizes="(max-width: 820px) 51vw, 30vw"
            width="900"
            height="1350"
            alt=""
            loading="lazy"
            decoding="async"
            ref={picture}
          />
        </span>
        <span className="bb-mic" aria-hidden="true"><Icon icon="microphone" /></span>
      </a>
      <footer className="bb-dark">
        <p>{team}</p>
        <p>{pictures}</p>
      </footer>
    </section>
  );
}
