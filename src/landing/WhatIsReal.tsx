import {useRef, useState, type KeyboardEvent} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {words} from '../data/words';
import jar from '../pictures/jar.webp';
import jarSmall from '../pictures/jar-s.webp';
import {isCalm} from './motion';
import {RisingTitle} from './RisingTitle';

const {real} = words.landing;

/** Six labelled jars. The label says what is inside, and a tap opens it. */
export function WhatIsReal() {
  const [open, setOpen] = useState(0);
  const shelf = useRef<HTMLDivElement>(null);

  const choose = (i: number) => {
    setOpen(i);
    const chosen = shelf.current!.children[i] as HTMLButtonElement;
    chosen.focus({preventScroll: true});
    shelf.current!.scrollTo({left: chosen.offsetLeft - 16, behavior: isCalm() ? 'auto' : 'smooth'});
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const last = real.parts.length - 1;
    const to = {ArrowRight: open === last ? 0 : open + 1, ArrowLeft: open === 0 ? last : open - 1, Home: 0, End: last}[event.key];
    if (to === undefined) return;
    event.preventDefault();
    choose(to);
  };

  return (
    <section id="real" className="bb-real">
      <RisingTitle>{real.title}</RisingTitle>
      <div className="bb-shelf" role="tablist" aria-label={real.title} onKeyDown={onKeyDown} ref={shelf}>
        {real.parts.map(({title}, i) => (
          <button
            key={title}
            type="button"
            role="tab"
            id={`bb-jar-${i}`}
            aria-controls={`bb-inside-${i}`}
            aria-selected={i === open}
            tabIndex={i === open ? 0 : -1}
            onClick={() => choose(i)}>
            <img
              src={jar}
              srcSet={`${jarSmall} 520w, ${jar} 829w`}
              sizes="(max-width: 820px) 41vw, 14vw"
              width="829"
              height="1240"
              alt=""
              loading="lazy"
              decoding="async"
            />
            <span>{title}</span>
          </button>
        ))}
      </div>
      <div className="bb-inside">
        {real.parts.map(({title, text}, i) => (
          <div key={title} role="tabpanel" id={`bb-inside-${i}`} aria-labelledby={`bb-jar-${i}`} tabIndex={0} hidden={i !== open}>
            <Heading level={3}>{title}</Heading>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
