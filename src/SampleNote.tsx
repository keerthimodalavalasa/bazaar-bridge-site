import {useEffect, useEffectEvent, type CSSProperties} from 'react';
import type {Maker} from './data/makers';
import {words} from './data/words';
import {speak, stop} from './services/speak';
import {SoundBars} from './SoundBars';
import {Note} from './Words';

/** Long enough to read it, when no voice comes */
const READ_MS = (count: number) => 2600 + count * 200;
/** A voice that has started but never ends */
const LONGEST_MS = 25_000;

/** A sample maker's note: her voice, and her words one after another. Then the page goes on by itself. */
export function SampleNote({maker, onEnd}: {maker: Maker; onEnd: () => void}) {
  const {said} = maker.note;
  const spoken = said.split(' ');
  const goOn = useEffectEvent(onEnd);
  const count = spoken.length;

  useEffect(() => {
    let timer = window.setTimeout(goOn, READ_MS(count));
    const wait = (ms: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(goOn, ms);
    };
    void speak({hi: said, en: ''}, {onStart: () => wait(LONGEST_MS), onEnd: () => wait(500)});
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [said, count]);

  return (
    <div className="bb-sample">
      <Note line={words.sample.whose(maker)} />
      <p className="bb-said" lang="hi" aria-label={said}>
        {spoken.map((word, i) => <span key={i} style={{'--i': i} as CSSProperties} aria-hidden="true">{word} </span>)}
      </p>
      <p>{maker.saidEn}</p>
      <SoundBars recording={null} count={17} />
    </div>
  );
}
