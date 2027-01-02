import {useEffect, useLayoutEffect, useReducer, useRef, useState} from 'react';
import {Link} from '@astryxdesign/core/Link';
import {findCommand, type Command} from './commands';
import {makerOf, makers, type Maker} from './data/makers';
import {words, type Line} from './data/words';
import {endOf} from './ending';
import {dealAt, firstFlow, flowReducer, isMessage, mainEvent, saleAt, type FlowEvent, type Moment} from './flow';
import {Listen} from './Listen';
import {nextQuestion} from './logic/note';
import {MicNote, MicRow, Stuck, stuckLine, Unsure} from './MicRow';
import {MomentButtons, MomentView} from './Moments';
import {OWN_GROUND} from './pictures';
import {writeQuote} from './services/quote';
import {speak, stop as stopSpeaking} from './services/speak';
import {isConnected} from './services/voice';
import {setGround} from './ground';
import {SoundBars} from './SoundBars';
import {TypeNote} from './TypeNote';
import {useVoiceNote} from './useVoiceNote';
import {Action, Note, Words} from './Words';
import './styles/app.css';

/** Long enough for a few taps in a row. Then the line with the new number is read once. */
const CHANGED_MS = 800;

function spokenLine(moment: Moment, before?: Moment): Line | undefined {
  const {step, note, asked, costs, isUnclear, quoteText} = moment;
  const sale = saleAt(moment);
  const deal = dealAt(moment);
  switch (step) {
    case 'start':
      return words.start.say;
    case 'readback':
      return sale && words.readback.say(sale.details);
    case 'unclear':
      return words.questions[nextQuestion(note?.details ?? {}) ?? 'product'];
    case 'buyers':
      return sale && sale.matches.length > 0 ? words.buyers.say(sale.matches) : undefined;
    case 'ask':
      return asked && note?.details.product && words.ask.say(asked, note.details.product, isUnclear, costs);
    case 'costs':
      return deal && words.costs.say(deal.details.product, deal.costs, deal.check);
    case 'cost':
      return deal && words.cost.say(deal);
    case 'quote':
      return deal && quoteText && words.quote.say(words.quote.message(deal, quoteText));
    case 'group': {
      if (!deal?.group) return;
      const {product} = deal.details;
      const [wants, why, share] = [words.group.wants(product, deal.group), words.group.why(product, deal.group), words.group.share(product, deal.group)];
      return {hi: `${wants.hi} ${why.hi} ${share.hi}।`, en: `${wants.en} ${why.en} ${share.en}.`};
    }
    case 'counter':
      return deal?.counter && words.counter.say(deal.details.product, deal.counter);
    case 'done': {
      const end = endOf(moment, before);
      return words.done.say(end.line, end.deal);
    }
  }
}

const Back = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </svg>
);

type Props = {
  /** The sample maker this page was opened for. Without one it is for the visitor's own voice. */
  maker?: Maker;
  speaksFirst: boolean;
  /** She opens the landing page from its top, and not with Back */
  onAbout: () => void;
};

export function App({maker, speaksFirst, onAbout}: Props) {
  const [flow, send] = useReducer(flowReducer, firstFlow);
  const micRef = useRef<HTMLButtonElement>(null);
  const momentRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  const now = flow.moments[flow.moments.length - 1];
  const before = flow.moments.at(-2);
  // Her colour. What a visitor says gets a colour of its own.
  const ground = (now.note?.isSample ? makerOf(now.note) : now.note ? undefined : maker)?.ground ?? OWN_GROUND;
  useLayoutEffect(() => setGround(ground), [ground]);

  // The AI writes the words as soon as she has chosen a buyer. If she goes back, they are not used.
  useEffect(() => {
    const deal = now.step === 'quote' && !now.quoteText ? dealAt(now) : undefined;
    if (!deal?.buyer) return;
    const writing = new AbortController();
    void writeQuote(deal.details.product, deal.buyer.id, writing.signal).then((text) => {
      if (!writing.signal.aborted) send({type: 'written', text});
    });
    return () => writing.abort();
  }, [now]);

  // The message where her words weren't clear
  const [unsureAbout, setUnsureAbout] = useState<{moment: Moment; said: string; line: Line}>();
  const askAgain = (said: string, isOffline: boolean) => {
    if (!said && !isOffline) return words.listening.noWords;
    const matches = saleAt(now)?.matches ?? [];
    return now.step === 'buyers' && matches.length > 1 ? words.buyers.which(matches) : words.listening.unsure;
  };

  // From the read-back on, she can say the button she wants. In a browser that can't turn speech into words,
  // speaking does what the main button does.
  const nextEvent = mainEvent(flow);
  const asked = now.asked ?? (now.note && nextQuestion(now.note.details));
  const voice = useVoiceNote({
    asked,
    onNote: (note) => {
      // "No, not now" is an answer too, when the page asks about a low offer
      const command = now.asked && note.amount === undefined ? findCommand(now, note.said) : undefined;
      if (command) follow(command);
      else send({type: 'heard', note});
    },
    onWords: (said, isOffline) => {
      const command = said === null ? nextEvent : findCommand(now, said, nextEvent);
      if (command) return follow(command);
      const line = askAgain(said ?? '', isOffline);
      setUnsureAbout({moment: now, said: said ?? '', line});
      speak(line);
    },
  });
  function follow(command: Command) {
    if (command.type === 'play') return play();
    if (command.type === 'listen') return startNote();
    send(command);
  }
  const isStuck = voice.phase === 'stuck';
  const isListening = voice.isOn && !isStuck;
  const isUnsure = unsureAbout?.moment === now && !voice.isOn;
  // A whole new note. An answer to one question keeps that question on the page.
  const isNewNote = now.step === 'start' || (now.step === 'listening' && !now.note && !now.asked);
  const shown = now.step !== 'listening' ? now : isNewNote ? flow.moments[0] : flow.moments.findLast(isMessage)!;

  // Without a server that has a key, only the sample works, and the first screen says so
  const [hasService, setHasService] = useState<boolean>();
  useEffect(() => {
    void isConnected().then(setHasService);
  }, []);

  // She may not read, so she also hears why it stopped
  const problem = isStuck ? stuckLine(voice, now.asked !== undefined) : undefined;
  useEffect(() => {
    if (problem) speak(problem);
  }, [problem]);

  const say = (line?: Line) => {
    voice.cancel(); // so the microphone doesn't hear the page
    if (line) speak(line);
  };
  const play = () => say(now.step === 'sample' ? now.note && {hi: now.note.said, en: ''} : spokenLine(now, before));

  useEffect(() => {
    const isSilent = flow.wentBack || (now.step === 'start' && !speaksFirst);
    const line = isSilent ? undefined : spokenLine(now, before);
    // While she changes a number, the page waits until she is done
    const timer = line && setTimeout(() => void speak(line), now.isChanged ? CHANGED_MS : 0);
    return () => {
      clearTimeout(timer);
      stopSpeaking();
    };
    // The step before it can't change while she is here
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [now, flow.wentBack, speaksFirst]);

  // A new step starts from its top
  const step = `${flow.moments.length}-${now.step}`;
  useEffect(() => {
    stepRef.current!.scrollTop = 0;
  }, [step, isStuck, isUnsure]);

  // When the button she used goes away, the keyboard goes on from the new step or the microphone
  useEffect(() => {
    if (!flow.hasTapped || document.activeElement !== document.body) return;
    const next = isNewNote ? micRef.current : momentRef.current;
    next?.focus({preventScroll: true});
  }, [now, flow.hasTapped, isNewNote]);

  /** A tap on any button turns the microphone off first */
  const choose = (event: FlowEvent) => {
    voice.cancel();
    setUnsureAbout(undefined);
    send(event);
  };
  /** A new voice note: the story starts again */
  const startNote = () => {
    send({type: 'listen'});
    void voice.start();
  };
  /** The same as a voice note, for people who can't or don't want to speak */
  const typeNote = (text: string) => {
    stopSpeaking();
    send({type: 'listen'});
    void voice.sendText(text);
  };
  const sampleMaker = maker ?? makers[0];
  const hearSample = words.start.hearSample(sampleMaker);
  const useSample = () => choose({type: 'playSample', maker: sampleMaker.id});
  const cancel = () => choose({type: 'back'});
  const tapMic = () => {
    stopSpeaking();
    setUnsureAbout(undefined);
    if (voice.phase === 'recording') void voice.stop();
    else if (voice.isOn && !isStuck) cancelSpeaking();
    else if (nextEvent) void voice.start({followsWords: true});
    else startNote();
  };
  const cancelSpeaking = () => {
    if (now.step === 'listening') cancel();
    else voice.cancel();
  };

  const takesNote = ['start', 'listening', 'unclear', 'ask'].includes(now.step);
  // A typed note needs the service too, so without it the sample is there instead. A typed number doesn't.
  const canType = takesNote && (hasService !== false || now.asked !== undefined);
  const messages = flow.moments.filter(isMessage).length;
  /** The step where she chose to type. The field stays open for the next questions. */
  const [typesSince, setTypesSince] = useState<number>();
  // The first screen also has the sample when the service is there, for people who don't want to speak or type.
  // If her note fails, the message about that offers it again.
  const isFirstChoice = now.step === 'start' && typesSince === undefined;
  const offersSample = !voice.isOn && !now.asked && (isFirstChoice || (takesNote && hasService === false));

  // The microphone is the only thing to do here, so it says how to use it
  const showsHint = isNewNote || (now.step === 'done' && !nextEvent);

  return (
    <main className="bb-page">
      <div className="bb-top">
        <Link href="#" onClick={onAbout}><span className="bb-back"><Back />{words.allMakers}</span></Link>
        <span className="bb-tag">{words.sampleData}</span>
      </div>

      <div className="bb-step" aria-live="polite" ref={stepRef}>
        {isUnsure && <Unsure line={unsureAbout.line} said={unsureAbout.said} />}
        {problem && <Stuck voice={voice} line={problem} sample={hearSample} onSample={now.asked ? undefined : useSample} />}
        {/* The three buyers arrive one by one, so their step doesn't fade in as a whole. When a whole note failed,
            the reason takes the place of the question. */}
        <div key={step} className={shown.step === 'buyers' ? 'bb-moment' : 'bb-moment bb-enter'} hidden={problem && isNewNote} tabIndex={-1} ref={momentRef}>
          <MomentView
            moment={shown}
            before={before}
            maker={maker}
            send={shown === now ? choose : undefined}
          />
          {isListening && voice.isNote && <SoundBars recording={voice.recording} count={17} />}
        </div>
      </div>

      <div className="bb-dock">
        <div key={step} className="bb-buttons">
          <MomentButtons
            moment={now}
            main={nextEvent}
            send={choose}
            onSpeak={startNote}
            onMakers={onAbout}
          />
          {offersSample && (
            <Action line={hearSample} variant={maker || hasService === false ? 'primary' : undefined} onClick={useSample} />
          )}
        </div>
        {canType && typesSince !== undefined && (
          <TypeNote
            // A new step has an empty field. After a failed try her text is still there.
            key={messages}
            isHidden={isListening}
            isNumber={asked !== undefined && asked !== 'product' && asked !== 'time'}
            example={asked ? undefined : words.typing.example}
            hasAutoFocus={typesSince === messages}
            onSend={typeNote}
          />
        )}
        {!showsHint && <MicNote voice={voice} />}
        {/* It is at the bottom, so it doesn't move under her finger when the rest changes */}
        <MicRow
          voice={voice}
          onTap={tapMic}
          onCancel={cancelSpeaking}
          left={<Listen onClick={play} />}
          right={
            now.step === 'quote' ? <Action line={words.quote.close} variant="ghost" onClick={cancel} />
            : canType && typesSince === undefined ? <Action line={words.typing.open} variant="ghost" onClick={() => setTypesSince(messages)} />
            : undefined
          }
          ref={micRef}
        />
        {showsHint && (
          <div className="bb-hint">
            <Words line={isListening ? words.mic.stop : words.mic.hint} size="lg" weight="semibold" />
            {voice.isOn ? <MicNote voice={voice} />
              : now.step === 'start' && hasService !== undefined && (
                <Note line={hasService ? words.listening.sent : words.listening.notConnected} />
              )}
          </div>
        )}
      </div>
    </main>
  );
}
