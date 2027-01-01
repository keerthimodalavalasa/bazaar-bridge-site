import {useEffect, useRef, useState} from 'react';
import {sampleCosts, sampleDetails} from '../data/story';
import {words} from '../data/words';
import {sampleOffer} from '../logic/deal';
import {checkPrice} from '../logic/price';
import beam from '../pictures/beam.webp';
import coins from '../pictures/coins.webp';
import fork from '../pictures/fork.webp';
import jarLow from '../pictures/jar-low.webp';
import pan from '../pictures/pan.webp';
import {clamp, createSpring, move, type Spring} from './motion';
import {RisingTitle} from './RisingTitle';

const {no} = words.landing;
const [LOWEST, HIGHEST] = [140, 190];
/** From the middle of the beam to a hook, in the units of landing.css */
const ARM = 676;
const MOST_DEGREES = 9;

/** A real balance scale: her cost on one side, the price on the other */
export function BadPrice() {
  const [price, setPrice] = useState(() => sampleOffer(sampleDetails.pricePerKg));
  const [isSeen, setIsSeen] = useState(false);
  const check = checkPrice(price, sampleCosts);
  const scale = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLImageElement>(null);
  const costPan = useRef<HTMLDivElement>(null);
  const pricePan = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring>(null);

  useEffect(() => {
    const tilt = createSpring((degrees) => {
      const angle = (degrees * Math.PI) / 180;
      const inwards = (ARM * (1 - Math.cos(angle))).toFixed(2);
      const down = (ARM * Math.sin(angle)).toFixed(2);
      move(beamRef.current, `rotate(${degrees.toFixed(3)}deg)`);
      move(costPan.current, `translate3d(calc(var(--u) * ${inwards}), calc(var(--u) * -${down}), 0)`);
      move(pricePan.current, `translate3d(calc(var(--u) * -${inwards}), calc(var(--u) * ${down}), 0)`);
    }, {stiff: 46, damp: 6});
    spring.current = tilt;
    return tilt.stop;
  }, []);

  // It starts level, and tips when people see it
  useEffect(() => {
    const seen = new IntersectionObserver(([{isIntersecting}]) => isIntersecting && setIsSeen(true), {threshold: 0.5});
    seen.observe(scale.current!);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (isSeen) spring.current!.set(clamp(check.profitPerKg * 0.34, -MOST_DEGREES, MOST_DEGREES));
  }, [isSeen, check.profitPerKg]);

  return (
    <section id="no" className="bb-no bb-dark">
      <RisingTitle>{no.title}</RisingTitle>
      <div className="bb-scale" aria-hidden="true" ref={scale}>
        <img className="bb-fork" src={fork} width="140" height="300" alt="" loading="lazy" />
        <img className="bb-beam" src={beam} width="1400" height="392" alt="" loading="lazy" ref={beamRef} />
        <div className="bb-pan bb-pan-cost" ref={costPan}>
          <img className="bb-dish" src={pan} width="432" height="699" alt="" loading="lazy" />
          <img className="bb-load" src={jarLow} width="380" height="451" alt="" loading="lazy" />
          <span className="bb-tag-line">{no.cost} <b>{words.cost.rupees(check.costPerKg)}</b></span>
        </div>
        <div className="bb-pan bb-pan-price" ref={pricePan}>
          <img className="bb-dish" src={pan} width="432" height="699" alt="" loading="lazy" />
          <img className="bb-load" src={coins} width="260" height="226" alt="" loading="lazy" />
          <span className="bb-tag-line">{no.price} <b>{words.cost.rupees(price)}</b></span>
        </div>
      </div>
      <p className="bb-verdict" data-status={check.status} aria-live="polite">
        <b>{no.at(price)}</b>
        <span>{no.result(check)}</span>
      </p>
      <div className="bb-price">
        <label htmlFor="bb-price">{no.move}</label>
        {/* The browser's own slider. The one from Astryx has a 20px handle, and that is too small for a thumb. */}
        <input
          id="bb-price"
          type="range"
          min={LOWEST}
          max={HIGHEST}
          step="5"
          value={price}
          aria-valuetext={no.perKg(price)}
          onChange={(event) => setPrice(Number(event.target.value))}
        />
        <div className="bb-ends" aria-hidden="true">
          <span>{words.cost.rupees(LOWEST)}</span>
          <span>{words.cost.rupees(HIGHEST)}</span>
        </div>
      </div>
    </section>
  );
}
