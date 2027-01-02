import {Activity, useEffect, useEffectEvent, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {App} from './App';
import {makers} from './data/makers';
import {Landing} from './Landing';

/** #demo is for the visitor's own voice, and #cups opens the app as the maker of the cups */
const isDemo = (hash: string) => hash === '#demo' || makers.some(({id}) => hash === `#${id}`);
const scrollTo = (top: number) => window.scrollTo({top, behavior: 'instant'});

/** A basic phone needs half a second to get a fade ready. There the demo opens at once instead. */
const isBasicPhone = ((navigator as {deviceMemory?: number}).deviceMemory ?? 8) <= 4;

/** Changes the page with a short fade. Without that feature, or with reduced motion, it changes at once. */
function changePage(change: () => void) {
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('startViewTransition' in document) || isCalm || isBasicPhone) return change();
  const {ready, finished} = document.startViewTransition(change);
  // For example, the phone was turned. Then the new page is there without the fade.
  for (const part of [ready, finished]) part.catch(() => {});
}

/** The app for a maker or for #demo, and the landing page for everything else */
export function Root() {
  const [hash, setHash] = useState(window.location.hash);
  const showsDemo = isDemo(hash);
  // The landing page stays as it was while the demo is open. Who opens the demo first doesn't load its pictures.
  const [hasLanding, setHasLanding] = useState(!showsDemo);
  // A browser allows sound only after a tap, so the first line is spoken only when she came from the landing page
  const [cameFromLanding, setCameFromLanding] = useState(false);
  /** Where people were on the landing page, and which link they used */
  const left = useRef<{top: number; link: Element | null}>(null);

  const onHashChange = useEffectEvent(() => {
    const wanted = window.location.hash;
    const demo = isDemo(wanted);
    if (wanted === hash || (!demo && !showsDemo)) return setHash(wanted);
    if (demo && !showsDemo) left.current = {top: left.current?.top ?? 0, link: document.activeElement};
    const back = left.current;
    changePage(() => {
      flushSync(() => {
        setHash(wanted);
        setCameFromLanding(true);
        if (!demo) setHasLanding(true);
      });
      const place = () => scrollTo(demo || !back ? 0 : back.top);
      place();
      // The browser may also move the page after Back, so this sets the place once more
      requestAnimationFrame(place);
      if (demo) document.querySelector<HTMLElement>('.bb-page .bb-moment')?.focus({preventScroll: true});
      else if (back?.link instanceof HTMLElement) back.link.focus({preventScroll: true});
    });
  });
  const onScroll = useEffectEvent(() => {
    if (!showsDemo && !isDemo(window.location.hash)) left.current = {top: window.scrollY, link: null};
  });

  useEffect(() => {
    const change = () => onHashChange();
    const scroll = () => onScroll();
    window.addEventListener('hashchange', change);
    window.addEventListener('scroll', scroll, {passive: true});
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('scroll', scroll);
    };
  }, []);

  return (
    <>
      {hasLanding && (
        <Activity mode={showsDemo ? 'hidden' : 'visible'}>
          <Landing />
        </Activity>
      )}
      {showsDemo && (
        <App
          key={hash}
          maker={makers.find(({id}) => hash === `#${id}`)}
          speaksFirst={cameFromLanding}
          onAbout={() => (left.current = null)}
        />
      )}
    </>
  );
}
