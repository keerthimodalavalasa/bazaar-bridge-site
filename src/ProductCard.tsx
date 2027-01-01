import {words} from './data/words';
import type {Details} from './logic/note';
import {Note, Words} from './Words';

export function ProductCard({product, kgPerWeek, pricePerKg}: Details) {
  return (
    <div className="bb-card bb-light bb-product">
      <div className="bb-photo">
        <Note line={words.card.photo} />
      </div>
      <div className="bb-lines">
        <Words line={product} size="xl" weight="semibold" />
        <Words line={words.readback.quantity(kgPerWeek)} />
        <Words line={words.readback.price(pricePerKg)} size="xl" weight="bold" />
      </div>
    </div>
  );
}
