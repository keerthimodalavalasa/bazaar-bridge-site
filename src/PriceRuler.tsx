import {useState, type CSSProperties, type ReactNode} from 'react';
import {words} from './data/words';
import {checkPrice, rulerFor, type Costs} from './logic/price';

type Props = {
  /** For a screen reader, and next to the price */
  label: string;
  name?: ReactNode;
  safe: (price: number) => string;
  price: number;
  costs: Costs;
  onChange: (price: number) => void;
};

/**
 * A price that she can move. The lowest safe one has a mark.
 * It is the browser's own slider: the one from Astryx adds 36 KB, and her phone would pay for that.
 */
export function PriceRuler({label, name = label, safe, price, costs, onChange}: Props) {
  // The ends stay where they are while she moves it
  const [{min, max, step}] = useState(() => rulerFor(price, costs));
  const {lowestSafe} = checkPrice(price, costs);
  const at = Math.min(1, Math.max(0, (lowestSafe - min) / (max - min)));
  return (
    <div className="bb-ruler">
      <div className="bb-ruler-head">{name}<strong>{words.rupees(price)}</strong></div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={words.rupees(price)}
        min={min}
        max={max}
        step={step}
        value={price}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="bb-ruler-mark" style={{'--at': at} as CSSProperties}><span>{safe(lowestSafe)}</span></div>
    </div>
  );
}
