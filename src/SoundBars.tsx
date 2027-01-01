import {useEffect, useRef, type CSSProperties} from 'react';
import type {Recording} from './services/record';

/** Bars that follow the real sound, loudest in the middle. Without a recording they wait. */
export function SoundBars({recording, count}: {recording: Recording | null; count: number}) {
  const bars = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!recording) return;
    let frame = 0;
    const middle = (count - 1) / 2;
    const draw = () => {
      if (!bars.current) return; // the bars have just gone away
      const levels = recording.levels();
      [...bars.current.children].forEach((bar, i) => {
        const level = levels[Math.round((Math.abs(i - middle) / (middle + 1)) * levels.length)] ?? 0;
        (bar as HTMLElement).style.setProperty('--level', level.toFixed(2));
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [recording, count]);

  return (
    <div className={recording ? 'bb-bars' : 'bb-bars bb-waits'} ref={bars} aria-hidden="true">
      {Array.from({length: count}, (_, i) => <span key={i} style={{'--i': i} as CSSProperties} />)}
    </div>
  );
}
