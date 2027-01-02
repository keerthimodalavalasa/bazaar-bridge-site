import {IconButton} from '@astryxdesign/core/IconButton';
import type {Line} from './data/words';
import {Words} from './Words';

const Sign = ({isMore}: {isMore?: boolean}) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d={isMore ? 'M5 12h14M12 5v14' : 'M5 12h14'} />
  </svg>
);

type Props = {
  line: Line;
  /** The number, as she sees it */
  shown: string;
  value: number;
  step: number;
  /** Missing while nothing can be changed */
  onSet?: (value: number) => void;
};

/** A number with a button on each side, so that she can correct it without typing */
export function Stepper({line, shown, value, step, onSet}: Props) {
  return (
    <div className="bb-stepper">
      <Words line={line} size="lg" />
      <div>
        {onSet && <IconButton label={`${line.hi}: कम`} icon={<Sign />} size="lg" onClick={() => onSet(Math.max(0, value - step))} />}
        <strong aria-live="polite">{shown}</strong>
        {onSet && <IconButton label={`${line.hi}: ज़्यादा`} icon={<Sign isMore />} size="lg" onClick={() => onSet(value + step)} />}
      </div>
    </div>
  );
}
