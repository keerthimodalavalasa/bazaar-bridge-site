import {Card} from '@astryxdesign/core/Card';
import {words} from './data/words';
import {Note, Words} from './Words';

export function ProductCard() {
  return (
    <Card>
      <div className="bb-product">
        <div className="bb-photo">
          <Note line={words.card.photo} />
        </div>
        <div className="bb-lines">
          <Words line={words.readback.product} size="lg" weight="semibold" />
          <Words line={words.readback.quantity} />
          <Words line={words.readback.price} size="xl" weight="bold" />
        </div>
      </div>
    </Card>
  );
}
