import type {CSSProperties, Ref} from 'react';

type Props = {text: string; side: 'left' | 'right'; ref?: Ref<HTMLSpanElement>};

/** A very large word. Each letter can move by itself, like a sound bar. The same words are also there as normal text. */
export function Giant({text, side, ref}: Props) {
  return (
    <span className={`bb-giant bb-giant-${side}`} aria-hidden="true" ref={ref}>
      {[...text].map((letter, i) =>
        letter === ' ' ? ' ' : <i key={i} style={{'--i': i} as CSSProperties}>{letter}</i>,
      )}
    </span>
  );
}
