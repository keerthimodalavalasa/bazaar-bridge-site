import {useRef} from 'react';
import {words} from '../data/words';
import terrace from '../pictures/terrace.webp';
import terraceSmall from '../pictures/terrace-s.webp';
import {clamp, isCalm, isSmall, move, useScroll} from './motion';

/** The photo opens up to the whole screen while people scroll */
export function Rooftop() {
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);

  useScroll(track, (scrolled, screen, {top, height}) => {
    if (isCalm()) {
      frame.current!.style.clipPath = '';
      return move(picture.current, '');
    }
    if (scrolled < top - screen || scrolled > top + height) return;
    const part = clamp((scrolled - top + screen * 0.55) / (screen * 1.35));
    const closed = (1 - part) ** 2;
    const [down, across] = isSmall() ? [22, 10] : [16, 22];
    frame.current!.style.clipPath =
      `inset(${(down * closed).toFixed(2)}svh ${(across * closed).toFixed(2)}vw round ${(32 * closed).toFixed(1)}px)`;
    move(picture.current, `scale(${(1 + 0.14 * closed).toFixed(4)})`);
  });

  return (
    <div className="bb-photo-track" ref={track}>
      <div className="bb-rooftop" ref={frame}>
        <img
          src={terrace}
          srcSet={`${terraceSmall} 820w, ${terrace} 1536w`}
          sizes="100vw"
          width="1536"
          height="1024"
          alt={words.landing.terrace}
          loading="lazy"
          decoding="async"
          ref={picture}
        />
      </div>
    </div>
  );
}
