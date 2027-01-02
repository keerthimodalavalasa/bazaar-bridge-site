import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {makers, type Maker} from './data/makers';
import {words} from './data/words';
import {setGround} from './ground';
import {Speaker} from './Listen';
import {findSale, makeDeal} from './logic/deal';
import type {Details} from './logic/note';
import {MoneyBars} from './MoneyBars';
import {pictures} from './pictures';
import {PriceRuler} from './PriceRuler';
import {speak, stop} from './services/speak';
import './styles/landing.css';

const {landing} = words;

const Brand = () => (
  <span className="bb-brand"><img src="/favicon.svg" alt="" width="32" height="32" />{landing.name}</span>
);

/** One maker, one price, and what it means for her. This is the whole idea of the app, in rupees. */
function Stall({maker}: {maker: Maker}) {
  const details = maker.note.details as Details;
  const [price, setPrice] = useState(details.price);
  const deal = makeDeal(findSale({...details, price}), maker.costs);
  const {check, costs} = deal;
  const isSafe = check.status === 'safe';
  const handPay = landing.handPay(price, costs);
  // The price jumps, so the ruler gets new ends
  const [jumps, setJumps] = useState(0);
  const askForMore = () => {
    setPrice(check.lowestSafe);
    setJumps(jumps + 1);
  };
  return (
    <section className="bb-stall" aria-label={landing.madeUp(maker)}>
      <div className="bb-pitch">
        <h1 aria-live="polite">
          <span>{landing.sells(maker, price)}</span>{' '}
          <span data-status={check.status}>{landing.earns(check)}</span>
        </h1>
        <p className="bb-week">{landing.week(deal)}</p>
        <div className="bb-do">
          {!isSafe && <Button label={landing.ask(check.lowestSafe)} variant="primary" size="lg" onClick={askForMore} />}
          <Button label={landing.tryAs(maker)} variant={isSafe ? 'primary' : 'secondary'} size="lg" href={`#${maker.id}`} />
        </div>
      </div>
      <img className="bb-goods" src={pictures[maker.id].big} width="880" height="880" alt={details.product.en} />
      <div className="bb-sum bb-panel bb-padded">
        <MoneyBars
          price={price}
          costs={costs}
          check={check}
          labels={{
            gets: landing.gets, spends: landing.spends, make: maker.making.en, time: landing.herTime(costs), deliver: landing.carrying,
            loses: landing.loses, earns: landing.keeps,
          }}
        />
        {handPay && <p className="bb-hand">{handPay}</p>}
        <PriceRuler key={jumps} label={landing.price(details.product)} safe={landing.safe} price={price} costs={costs} onChange={setPrice} />
      </div>
      <div className="bb-what">
        <p>{landing.what}</p>
        <a className="bb-own" href="#demo"><span><Icon icon="microphone" /></span>{landing.ownVoice}</a>
      </div>
    </section>
  );
}

/** The landing page, for judges and other visitors */
export function Landing() {
  const [maker, setMaker] = useState(makers[0]);
  const [heard, setHeard] = useState<string>();
  const how = useRef<HTMLElement>(null);
  useLayoutEffect(() => setGround(maker.ground), [maker]);
  useEffect(() => stop, []);

  const hear = ({id, note}: Maker) => {
    if (heard === id) {
      stop();
      return setHeard(undefined);
    }
    setHeard(id);
    const end = () => setHeard((now) => (now === id ? undefined : now));
    void speak({hi: note.said, en: ''}, {onEnd: end, onSilent: end});
  };

  return (
    <div className="bb-landing">
      <a className="bb-skip" href="#how" onClick={(event) => { event.preventDefault(); how.current!.focus(); }}>{landing.skip}</a>
      <header className="bb-bar"><Brand /><span className="bb-tag">{words.sampleData}</span></header>
      <main>
        <div className="bb-hero">
          <Stall key={maker.id} maker={maker} />
          <div className="bb-stalls" role="group" aria-label={landing.choose}>
            {makers.map((one) => (
              <button key={one.id} type="button" aria-pressed={one === maker} style={{backgroundColor: one.ground}} onClick={() => setMaker(one)}>
                <img src={pictures[one.id].small} width="200" height="200" alt="" />
                {one.name.en}
              </button>
            ))}
          </div>
        </div>

        <section className="bb-how" id="how" tabIndex={-1} ref={how}>
          <h2>{landing.how.title}</h2>
          <ol>
            {landing.how.steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
          </ol>
        </section>

        <section className="bb-voices">
          <h2>{landing.voices.title}</h2>
          <p>{landing.voices.text}</p>
          <ul>
            {makers.map((one) => (
              <li key={one.id} data-plays={heard === one.id || undefined}>
                <i style={{backgroundColor: one.ground}} aria-hidden="true" />
                <img src={pictures[one.id].small} width="200" height="200" alt="" loading="lazy" />
                <div>
                  <p lang="hi">{one.note.said}</p>
                  <p>{one.saidEn} <b>{landing.voices.result(one)}</b></p>
                </div>
                <div>
                  <IconButton label={landing.voices.hear(one)} icon={<Speaker />} size="lg" onClick={() => hear(one)} />
                  <Button label={landing.voices.tryAs(one)} size="lg" href={`#${one.id}`} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bb-real">
          <h2>{landing.real.title}</h2>
          <dl>
            {landing.real.parts.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
          </dl>
          <footer><Brand /><span>{landing.team}</span></footer>
        </section>
      </main>
    </div>
  );
}
