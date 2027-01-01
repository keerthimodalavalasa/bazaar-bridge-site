import {useLayoutEffect, useRef, useState} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {words} from '../data/words';
import jarLow from '../pictures/jar-low.webp';
import {layBridge, MIC_SIZE, pace, type Bridge} from './bridge';
import {clamp, move, useCalm, useScroll} from './motion';

const {how, voiceNote, check: {status, sum, answer}, quote: deal} = words.landing;
const quote = words.quote.forBuyer(deal);
/** How far to scroll for each pixel sideways */
const SCROLL = 1.15;

function Land({bridge: {width, height, river, thick, paths}}: {bridge: Bridge}) {
  return (
    <svg className="bb-land" width={width} height={height}>
      <rect {...river} fill="var(--bb-leaf)" />
      <g fill="none" strokeLinecap="round">
        <path d={paths.ripples} stroke="var(--bb-deep)" strokeOpacity="0.45" strokeWidth="4" />
        <path d={paths.hangers} stroke="var(--bb-green)" strokeWidth="3" />
        <path d={paths.cable} stroke="var(--bb-green)" strokeWidth="6" />
        <path d={paths.towers} stroke="var(--bb-green)" strokeWidth={thick.tower} />
        <path d={paths.deck} stroke="var(--bb-green)" strokeWidth={thick.deck} />
        <path d={paths.bars} stroke="var(--bb-deep)" strokeWidth={thick.bar} />
      </g>
      <path d={paths.sides} fill="var(--bb-deep)" />
    </svg>
  );
}

/** One trip: her microphone rolls over her own voice, crosses the bridge and arrives as the quote */
export function HowItWorks() {
  const isTrip = !useCalm();
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const rider = useRef<HTMLSpanElement>(null);
  const [laid, setLaid] = useState<Bridge>();
  const bridge = isTrip ? laid : undefined;

  useLayoutEffect(() => {
    if (!isTrip) return;
    const lay = () => setLaid(layBridge(pin.current!.clientWidth, pin.current!.clientHeight, voiceNote.hi));
    lay();
    window.addEventListener('resize', lay);
    return () => window.removeEventListener('resize', lay);
  }, [isTrip]);

  useScroll(section, (scrolled, screen, {top, height}) => {
    if (!bridge || scrolled < top - screen || scrolled > top + height) return;
    const part = pace(clamp((scrolled - top) / (bridge.travel * SCROLL)));
    const x = part * bridge.travel;
    for (const layer of [back, front]) move(layer.current, `translate3d(${-x.toFixed(1)}px, 0, 0)`);
    const middle = Math.round((x + (bridge.width - bridge.travel) / 2) / 4);
    const ground = bridge.ground[clamp(middle, 0, bridge.ground.length - 1)];
    move(rider.current, `translate3d(0, ${(ground - MIC_SIZE).toFixed(1)}px, 0) rotate(${(part * bridge.turns).toFixed(1)}deg)`);
  }, bridge);

  const layer = bridge && {inlineSize: bridge.width};
  const stop = (i: 1 | 2) => bridge && {insetInlineStart: bridge.stops[i] - bridge.wide / 2, inlineSize: bridge.wide};
  return (
    <section
      id="how"
      className={isTrip ? 'bb-how bb-trip' : 'bb-how'}
      // The last screen of it stays under the next section
      style={bridge && {blockSize: bridge.travel * SCROLL + bridge.height * 2}}
      ref={section}>
      <div className="bb-how-pin" ref={pin}>
        <Heading level={2} className="bb-title">{how.title}</Heading>
        {bridge && (
          <>
            <div className="bb-travel" style={layer} aria-hidden="true" ref={back}><Land bridge={bridge} /></div>
            <span className="bb-mic bb-rider" aria-hidden="true" ref={rider}><Icon icon="microphone" /></span>
          </>
        )}
        <div className="bb-travel" style={layer} ref={front}>
          <div className="bb-stop bb-stop-speak" style={bridge && {inlineSize: bridge.wide}}>
            <Heading level={3}>{how.speak}</Heading>
            <p className="bb-says" lang="hi">{voiceNote.hi}</p>
            <p className="bb-means">{voiceNote.en}</p>
          </div>
          <div className="bb-stop bb-stop-check" style={stop(1)}>
            <Heading level={3}>{how.check}</Heading>
            <p className="bb-sum-line" data-status={status}>{sum}</p>
            <p className="bb-means"><span lang="hi">{answer.hi}</span><br />{answer.en}</p>
          </div>
          <div className="bb-stop bb-stop-quote" style={stop(2)}>
            <Heading level={3}>{how.quote}</Heading>
            <div className="bb-stand">
              <div className="bb-paper">
                <p className="bb-paper-title">{quote.title}</p>
                <p>{quote.product}</p>
                <p>{quote.quantity}</p>
                <p className="bb-paper-price">{quote.price}</p>
                <p className="bb-paper-from">{quote.from}</p>
              </div>
              <img src={jarLow} width="380" height="451" alt="" loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
