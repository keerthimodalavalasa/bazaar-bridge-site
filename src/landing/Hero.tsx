import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {words} from '../data/words';
import branch from '../pictures/branch.webp';
import branchSmall from '../pictures/branch-s.webp';
import cut from '../pictures/cut.webp';
import jar from '../pictures/jar.webp';
import jarSmall from '../pictures/jar-s.webp';
import {speak, stop as stopSpeaking} from '../services/speak';
import {Giant} from './Giant';
import {clamp, createSpring, hasMouse, isCalm, isSmall, loudness, move, useScroll, type Spring} from './motion';

const {landing} = words;
const noteWords = landing.voiceNote.hi.split(' ');
/** About how long it takes to say, when the voice doesn't tell */
const NOTE_SECONDS = 0.9 + landing.voiceNote.hi.length * 0.072;
/** How much taller a letter gets at the loudest moment */
const STRETCH = 0.34;

/** quiet: nothing was played yet. waiting: the voice is on its way. stopped: in the middle. done: to the end. */
type Stage = 'quiet' | 'waiting' | 'speaking' | 'stopped' | 'done';

/** Plays the sample note. The giant letters move while she speaks, and then the page answers her. */
function useSampleNote(moveLetters: (ms: number) => void, onAnswer: () => void) {
  const [stage, setStage] = useState<Stage>('quiet');
  const [said, setSaid] = useState(0);
  const [hasVoice, setHasVoice] = useState(true);
  const turn = useRef<AbortController>(null);

  const leave = () => {
    if (!turn.current) return;
    turn.current.abort();
    turn.current = null;
    stopSpeaking();
    moveLetters(-1);
  };
  const stop = () => {
    leave();
    setStage('stopped');
  };
  const play = () => {
    leave();
    const {signal} = (turn.current = new AbortController());
    setStage('waiting');
    setSaid(0);
    let isOver = false;
    const begin = (seconds = NOTE_SECONDS) => {
      if (signal.aborted) return;
      setStage('speaking');
      const startedAt = performance.now();
      const follow = (now: number) => {
        if (isOver || signal.aborted) return;
        const ms = Math.max(0, now - startedAt);
        setSaid(Math.min(noteWords.length, Math.ceil((ms / 1000 / seconds) * noteWords.length * 1.1)));
        moveLetters(ms);
        requestAnimationFrame(follow);
      };
      requestAnimationFrame(follow);
    };
    const finish = () => {
      if (signal.aborted) return;
      isOver = true;
      moveLetters(-1);
      setSaid(noteWords.length);
      setStage('done');
      onAnswer();
      void speak(landing.check.answer);
    };
    void speak(landing.voiceNote, {
      onStart: begin,
      onEnd: finish,
      onSilent: () => {
        setHasVoice(false);
        begin();
        setTimeout(finish, NOTE_SECONDS * 1000);
      },
    });
  };

  // The demo opens, so nothing of this page is heard any more
  useEffect(
    () => () => {
      turn.current?.abort();
      turn.current = null;
      stopSpeaking();
      setStage('quiet');
    },
    [],
  );
  return {stage, said, hasVoice, play, stop};
}

const loud = loudness(landing.voiceNote.hi);

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const right = useRef<HTMLSpanElement>(null);
  const jarRef = useRef<HTMLDivElement>(null);
  const leanRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLImageElement>(null);
  const cutRef = useRef<HTMLImageElement>(null);
  const micRef = useRef<HTMLButtonElement>(null);
  const springs = useRef<Record<'leanX' | 'leanY' | 'tag' | 'pullX' | 'pullY', Spring>>(null);
  const lastX = useRef<number>(null);

  const moveLetters = (ms: number) => {
    if (ms >= 0 && isCalm()) return;
    const letters = [left, right].flatMap((word) => [...word.current!.children] as HTMLElement[]);
    letters.forEach((letter, i) => move(letter, ms < 0 ? '' : `scaleY(${(1 + STRETCH * loud(Math.max(0, ms - i * 46))).toFixed(3)})`));
  };
  const note = useSampleNote(moveLetters, () => springs.current?.tag.push(60));
  const isPlaying = note.stage === 'waiting' || note.stage === 'speaking';

  // The jar leans to the pointer, its tag swings and the microphone pulls. Only with a mouse.
  useEffect(() => {
    const lean = {x: 0, y: 0};
    const pull = {x: 0, y: 0};
    const drawLean = () => move(leanRef.current, `perspective(1400px) rotateY(${lean.x.toFixed(2)}deg) rotateX(${lean.y.toFixed(2)}deg)`);
    const drawPull = () => {
      if (micRef.current) micRef.current.style.translate = `${pull.x.toFixed(1)}px ${pull.y.toFixed(1)}px`;
    };
    const soft = {stiff: 70, damp: 13};
    const quick = {stiff: 190, damp: 17};
    const all = (springs.current = {
      leanX: createSpring((x) => { lean.x = x; drawLean(); }, soft),
      leanY: createSpring((y) => { lean.y = y; drawLean(); }, soft),
      tag: createSpring((degrees) => move(tagRef.current, `rotate(${(6 + degrees).toFixed(2)}deg)`), {stiff: 60, damp: 3.4}),
      pullX: createSpring((x) => { pull.x = x; drawPull(); }, quick),
      pullY: createSpring((y) => { pull.y = y; drawPull(); }, quick),
    });
    return () => Object.values(all).forEach((spring) => spring.stop());
  }, []);

  const onPointerMove = ({clientX, clientY}: PointerEvent) => {
    if (!springs.current || !hasMouse() || isCalm()) return;
    const {leanX, leanY, tag, pullX, pullY} = springs.current;
    leanX.set((clientX / window.innerWidth - 0.5) * 8);
    leanY.set((0.5 - clientY / window.innerHeight) * 3);
    if (lastX.current !== null) tag.push(clamp((clientX - lastX.current) * -0.9, -26, 26));
    lastX.current = clientX;
    const mic = micRef.current!.getBoundingClientRect();
    const [x, y] = [clientX - mic.x - mic.width / 2, clientY - mic.y - mic.height / 2];
    const isNear = Math.hypot(x, y) < 130;
    pullX.set(isNear ? clamp(x * 0.12, -6, 6) : 0);
    pullY.set(isNear ? clamp(y * 0.12, -6, 6) : 0);
  };
  const onPointerLeave = () => {
    lastX.current = null;
    if (!springs.current) return;
    const {leanX, leanY, pullX, pullY} = springs.current;
    for (const spring of [leanX, leanY, pullX, pullY]) spring.set(0);
  };

  // While the next section slides over it, the front moves a little faster than the back
  useScroll(section, (scrolled, screen) => {
    if (isCalm()) return [left, right, jarRef, branchRef, cutRef].forEach(({current}) => move(current, ''));
    if (scrolled > screen * 1.05) return;
    const part = clamp(scrolled / screen);
    const up = (most: number) => `translate3d(0, ${(-part * most).toFixed(1)}px, 0)`;
    const apart = (part * 10).toFixed(2);
    move(left.current, isSmall() ? up(14) : `translate3d(-${apart}vw, 0, 0)`);
    move(right.current, isSmall() ? up(14) : `translate3d(${apart}vw, 0, 0)`);
    move(jarRef.current, up(26));
    move(cutRef.current, up(38));
    move(branchRef.current, `${up(64)} rotate(${isSmall() ? -16 : 14}deg)`);
  });

  return (
    <div className="bb-hero-track" id="top">
      <section
        className="bb-hero"
        data-note={note.stage}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        // The keyboard can reach a button that the next section already covers
        onFocus={({target}) => {
          if (window.scrollY > window.innerHeight * 0.25 && target.matches(':focus-visible')) window.scrollTo({top: 0});
        }}
        ref={section}>
        <Heading level={1}>
          <span className="bb-hidden">{landing.title}</span>
          <Giant text={landing.giant.left} side="left" ref={left} />
          <Giant text={landing.giant.right} side="right" ref={right} />
        </Heading>

        <div className="bb-bubble bb-bubble-note">
          <p lang="hi">
            {noteWords.map((word, i) => (
              <span key={i} className={i < note.said ? 'bb-said' : undefined}>{word} </span>
            ))}
          </p>
          <p>{landing.voiceNote.en}</p>
        </div>
        <div className="bb-bubble bb-bubble-answer" data-status={landing.check.status}>
          <p lang="hi"><span className="bb-said">{landing.check.answer.hi}</span></p>
          <p>{landing.check.answer.en}</p>
        </div>

        <div className="bb-jar" ref={jarRef}>
          <div className="bb-jar-lean" ref={leanRef}>
            <img
              src={jar}
              srcSet={`${jarSmall} 520w, ${jar} 829w`}
              sizes="(max-width: 820px) 44vw, 32vw"
              width="829"
              height="1240"
              alt={landing.jar}
              fetchPriority="high"
            />
            <div className="bb-price-tag" aria-hidden="true" ref={tagRef}><b>{landing.tag.price}</b> {landing.tag.unit}</div>
            <div className="bb-jar-face">
              <button
                type="button"
                className="bb-mic"
                aria-label={isPlaying ? landing.stop : landing.hear}
                aria-busy={note.stage === 'waiting'}
                onClick={isPlaying ? note.stop : note.play}
                ref={micRef}>
                <Icon icon={isPlaying ? 'stop' : 'microphone'} />
              </button>
              <span className="bb-mic-says" role="status">{note.hasVoice ? landing.hear : landing.noVoice}</span>
            </div>
          </div>
        </div>

        <img
          className="bb-branch"
          src={branch}
          srcSet={`${branchSmall} 400w, ${branch} 600w`}
          sizes="(max-width: 820px) 34vw, 20vw"
          width="600"
          height="633"
          alt=""
          ref={branchRef}
        />
        <img className="bb-cut" src={cut} width="560" height="365" alt="" ref={cutRef} />

        <div className="bb-corner bb-corner-words">
          <p className="bb-second" aria-hidden="true">{landing.second}</p>
          <p className="bb-lead">{landing.sentence}</p>
        </div>
        <div className="bb-corner bb-corner-go">
          <Button label={landing.tryDemo} href="#demo" variant="primary" size="lg" />
          <p>{landing.demoNote}</p>
        </div>
      </section>
    </div>
  );
}
