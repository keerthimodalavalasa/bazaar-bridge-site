import {Activity, useEffect, useEffectEvent, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {App} from './App';
import {Landing} from './Landing';

const isDemo = () => window.location.hash === '#demo';
const scrollTo = (top: number) => window.scrollTo({top, behavior: 'instant'});

/** The microphone that people can see now. It travels from one page to the other. */
const visibleMic = () =>
  [...document.querySelectorAll<HTMLElement>('.bb-mic')].find((mic) => {
    const {x, y, width, height} = mic.getBoundingClientRect();
    return width > 0 && mic.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });

/** A basic phone needs half a second to get a fade ready. There the demo opens at once instead. */
const isBasicPhone = ((navigator as {deviceMemory?: number}).deviceMemory ?? 8) <= 4;

/** Changes the page with a short fade. Without that feature, or with reduced motion, it changes at once. */
function changePage(change: () => void) {
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('startViewTransition' in document) || isCalm || isBasicPhone) return change();
  const from = visibleMic();
  if (from) from.style.viewTransitionName = 'bb-mic';
  let to: HTMLElement | undefined;
  const transition = document.startViewTransition(() => {
    if (from) from.style.viewTransitionName = '';
    change();
    to = from && visibleMic();
    if (to) to.style.viewTransitionName = 'bb-mic';
  });
  // For example, the phone was turned. Then the new page is there without the fade.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => {
    if (to) to.style.viewTransitionName = '';
  });
}

/** The demo for #demo, and the landing page for everything else */
export function Root() {
  const [showsDemo, setShowsDemo] = useState(isDemo);
  // The landing page stays as it was while the demo is open. Who opens the demo first doesn't load its pictures.
  const [hasLanding, setHasLanding] = useState(!showsDemo);
  // A browser allows sound only after a tap, so the first line is spoken only when she came from the landing page
  const [cameFromLanding, setCameFromLanding] = useState(false);
  /** Where people were on the landing page, and which link they used */
  const left = useRef<{top: number; link: Element | null}>(null);

  const onHashChange = useEffectEvent(() => {
    const demo = isDemo();
    if (demo === showsDemo) return;
    if (demo) left.current = {top: left.current?.top ?? 0, link: document.activeElement};
    const back = left.current;
    changePage(() => {
      flushSync(() => {
        setShowsDemo(demo);
        setCameFromLanding(true);
        if (!demo) setHasLanding(true);
      });
      const place = () => {
        if (demo || !back) return scrollTo(0);
        scrollTo(back.top);
      };
      place();
      // The browser may also move the page after Back, so this sets the place once more
      requestAnimationFrame(place);
      if (demo) document.querySelector<HTMLElement>('.bb-page .bb-mic')?.focus({preventScroll: true});
      else if (back?.link instanceof HTMLElement) back.link.focus({preventScroll: true});
    });
  });
  const onScroll = useEffectEvent(() => {
    if (!showsDemo && !isDemo()) left.current = {top: window.scrollY, link: null};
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

  // A link to one part of the landing page opens there, as soon as the bridge has its length
  useEffect(() => {
    const part = isDemo() ? null : document.getElementById(window.location.hash.slice(1));
    const frame = requestAnimationFrame(() => part?.scrollIntoView({behavior: 'instant'}));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      {hasLanding && (
        <Activity mode={showsDemo ? 'hidden' : 'visible'}>
          <Landing />
        </Activity>
      )}
      {showsDemo && <App speaksFirst={cameFromLanding} onAbout={() => (left.current = null)} />}
    </>
  );
}
