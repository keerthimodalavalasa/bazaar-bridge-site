import {useEffect, useRef} from 'react';
import type {Recording} from './services/record';

/** Five bars that follow the real sound. They are only shown with a real recording. */
export function SoundBars({recording}: {recording: Recording}) {
  const bars = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      if (!bars.current) return; // the bars have just gone away
      const levels = recording.levels();
      [...bars.current.children].forEach((bar, i) => {
        (bar as HTMLElement).style.setProperty('--level', levels[i].toFixed(2));
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [recording]);

  return (
    <div className="bb-bars" ref={bars} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
