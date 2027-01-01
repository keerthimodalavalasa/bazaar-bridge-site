import {words, type Line} from './data/words';
import {Action} from './Words';

const Speaker = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
  </svg>
);

/** Reads this step aloud again. It is in the same place at every step, with a picture for people who don't read. */
export function Listen({line = words.readback.play, onClick}: {line?: Line; onClick: () => void}) {
  return <Action line={line} icon={<Speaker />} variant="ghost" onClick={onClick} />;
}
