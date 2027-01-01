import {Card} from '@astryxdesign/core/Card';
import {words} from './data/words';
import type {Details} from './logic/note';
import {Note, Words} from './Words';

export function ProductCard({product, kgPerWeek, pricePerKg}: Details) {
  return (
    <Card>
      <div className="bb-product">
        <div className="bb-photo">
          <Note line={words.card.photo} />
        </div>
        <div className="bb-lines">
          <Words line={product} size="lg" weight="semibold" />
          <Words line={words.readback.quantity(kgPerWeek)} />
          <Words line={words.readback.price(pricePerKg)} size="xl" weight="bold" />
        </div>
      </div>
    </Card>
  );
}
