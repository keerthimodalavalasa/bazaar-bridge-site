import {useEffect, useEffectEvent, useRef, useState} from 'react';
import {words} from './data/words';
import {BadPrice} from './landing/BadPrice';
import {End} from './landing/End';
import {Hero} from './landing/Hero';
import {HowItWorks} from './landing/HowItWorks';
import {Rooftop} from './landing/Rooftop';
import {WhatIsReal} from './landing/WhatIsReal';
import './styles/landing.css';

const {name, menu, close, skip, tryDemo, how, no, real} = words.landing;
const links = [
  ['#how', how.title],
  ['#no', no.title],
  ['#real', real.title],
  ['#demo', tryDemo],
];

/** The landing page. Its menu lies behind it: the page drops down and shows it. */
export function Landing() {
  const [isOpen, setIsOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const openMenu = () => setIsOpen(true);
  const closeMenu = () => {
    setIsOpen(false);
    button.current!.focus({preventScroll: true});
  };
  useEffect(() => {
    if (isOpen) nav.current!.querySelector('a')!.focus({preventScroll: true});
  }, [isOpen]);
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) closeMenu();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  return (
    <div className={isOpen ? 'bb-landing bb-menu-open' : 'bb-landing'}>
      <a className="bb-skip" href="#how">{skip}</a>
      <nav id="bb-menu" className="bb-menu bb-dark" aria-label={menu} inert={!isOpen} ref={nav}>
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setIsOpen(false)}>{label}</a>
        ))}
      </nav>
      <div className="bb-sheet">
        <header className="bb-bar">
          <a className="bb-pill bb-logo" href="#top" onClick={() => setIsOpen(false)}>
            <img src="/favicon.svg" alt="" width="32" height="32" />
            {name}
          </a>
          <button
            type="button"
            className="bb-pill bb-menu-button"
            aria-label={isOpen ? close : menu}
            aria-expanded={isOpen}
            aria-controls="bb-menu"
            onClick={isOpen ? closeMenu : openMenu}
            ref={button}>
            <span aria-hidden="true">{menu}</span>
            <span aria-hidden="true">{close}</span>
          </button>
        </header>
        {/* A tap on the page closes the menu. With a keyboard, Escape and the button do that. */}
        <div onClick={isOpen ? closeMenu : undefined}>
          <main inert={isOpen}>
            <Hero />
            <HowItWorks />
            <BadPrice />
            <Rooftop />
            <WhatIsReal />
            <End />
          </main>
        </div>
      </div>
    </div>
  );
}
