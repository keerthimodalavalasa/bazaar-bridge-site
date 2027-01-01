// What the moving parts of the landing page share: springs, one scroll loop, and who wants less motion.
import {useEffectEvent, useLayoutEffect, useSyncExternalStore, type RefObject} from 'react';

/** Remembers the answer, because asking the browser while things move is slow */
function watch(query: string) {
  const list = window.matchMedia(query);
  let {matches} = list;
  list.addEventListener('change', (event) => (matches = event.matches));
  return {list, now: () => matches};
}
const {list: calm, now: isCalm} = watch('(prefers-reduced-motion: reduce)');
/** She asked her phone or computer for less motion */
export {isCalm};
export const hasMouse = watch('(hover: hover) and (pointer: fine)').now;
/** The same width as in landing.css */
export const isSmall = watch('(max-width: 820px)').now;

const onCalm = (change: () => void) => {
  calm.addEventListener('change', change);
  return () => calm.removeEventListener('change', change);
};
export const useCalm = () => useSyncExternalStore(onCalm, isCalm);

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, part: number) => from + (to - from) * part;

export function move(element: HTMLElement | null, transform: string) {
  if (element && element.style.transform !== transform) element.style.transform = transform;
}

// Springs. One loop moves them all, and it stops when everything is still.

export type Spring = {
  /** Where it goes */
  set: (to: number) => void;
  /** A little push, for example from the pointer */
  push: (speed: number) => void;
  /** Draws it again where it is, after the page has changed size */
  redraw: () => void;
  stop: () => void;
};

const moving = new Set<(seconds: number) => boolean>();
let isRunning = false;
let before = 0;

function run(now: number) {
  const seconds = Math.min((now - before) / 1000, 1 / 30);
  before = now;
  for (const step of moving) if (step(seconds)) moving.delete(step);
  isRunning = moving.size > 0;
  if (isRunning) requestAnimationFrame(run);
}

export function createSpring(draw: (value: number) => void, {stiff, damp}: {stiff: number; damp: number}): Spring {
  let value = 0;
  let speed = 0;
  let goal = 0;
  const step = (seconds: number) => {
    for (let i = 0; i < 2; i++) {
      speed += ((goal - value) * stiff - speed * damp) * (seconds / 2);
      value += speed * (seconds / 2);
    }
    const isStill = Math.abs(speed) < 0.002 && Math.abs(goal - value) < 0.002;
    if (isStill) [value, speed] = [goal, 0];
    draw(value);
    return isStill;
  };
  const wake = () => {
    if (isCalm()) {
      [value, speed] = [goal, 0];
      return draw(value);
    }
    moving.add(step);
    if (isRunning) return;
    isRunning = true;
    before = performance.now();
    requestAnimationFrame(run);
  };
  return {
    set: (to) => {
      goal = to;
      wake();
    },
    push: (more) => {
      speed += more;
      wake();
    },
    redraw: () => draw(value),
    stop: () => moving.delete(step),
  };
}

// Scrolling. Every part draws in the same frame, and only when the page has moved.

/** scrolled and screen are for the whole page. The part itself starts at top. All are in pixels. */
type Draw = (scrolled: number, screen: number, place: {top: number; height: number}) => void;
type Part = {element: HTMLElement; draw: Draw};
const parts = new Set<Part>();
let isAsked = false;

const ask = () => {
  if (isAsked) return;
  isAsked = true;
  requestAnimationFrame(() => {
    isAsked = false;
    drawAll();
  });
};

/** Reads the page first and then moves everything. Reading after each move would make the browser work it all out again. */
function drawAll() {
  const {scrollY, innerHeight} = window;
  const places = Array.from(parts, ({element, draw}) => ({draw, top: element.offsetTop, height: element.offsetHeight}));
  for (const {draw, top, height} of places) draw(scrollY, innerHeight, {top, height});
}

/** Draws at once, and again when the page scrolls or changes size. A new layout draws every part again. */
export function useScroll(element: RefObject<HTMLElement | null>, draw: Draw, layout?: object) {
  const latest = useEffectEvent(draw);
  useLayoutEffect(() => {
    const part: Part = {element: element.current!, draw: (...page) => latest(...page)};
    if (parts.size === 0) {
      window.addEventListener('scroll', ask, {passive: true});
      window.addEventListener('resize', ask);
    }
    parts.add(part);
    drawAll();
    return () => {
      parts.delete(part);
      if (parts.size > 0) return;
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  }, [element]);
  useLayoutEffect(() => {
    if (layout) drawAll();
  }, [layout]);
}

/** How loud each moment of a line is, from its syllables. It is a drawing, not a measurement. */
export const loudness = (text: string) => (ms: number) => {
  const beat = ms / 150;
  const letter = text[Math.floor(beat) % text.length];
  if (letter === ' ' || letter === ',') return 0;
  return Math.sin((beat % 1) * Math.PI) * (0.45 + (letter.charCodeAt(0) % 7) / 11);
};
