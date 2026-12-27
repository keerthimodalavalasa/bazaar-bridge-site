import {Icon} from '@astryxdesign/core/Icon';
import {words} from './data/words';

type Props = {isListening: boolean; onClick: () => void};

export function Mic({isListening, onClick}: Props) {
  const label = isListening ? words.mic.stop : words.mic.hint;
  return (
    <button type="button" className="bb-mic" lang="hi" aria-label={label.hi} onClick={onClick}>
      <Icon icon={isListening ? 'stop' : 'microphone'} />
    </button>
  );
}
