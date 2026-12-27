import type {Ref} from 'react';
import {Icon} from '@astryxdesign/core/Icon';
import {words} from './data/words';

type Props = {isListening: boolean; onClick: () => void; ref?: Ref<HTMLButtonElement>};

export function Mic({isListening, onClick, ref}: Props) {
  const label = isListening ? words.mic.stop : words.mic.hint;
  return (
    <button type="button" className="bb-mic" lang="hi" aria-label={label.hi} onClick={onClick} ref={ref}>
      <Icon icon={isListening ? 'stop' : 'microphone'} />
    </button>
  );
}
