import {useEffect, useReducer, useRef, useState} from 'react';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {findCommand, type Command} from './commands';
import {words, type Line} from './data/words';
import {dealAt, firstFlow, flowReducer, isMessage, mainEvent, saleAt, type FlowEvent, type Moment} from './flow';
import {Listen} from './Listen';
import {nextQuestion} from './logic/note';
import {MicNote, MicRow, Stuck, stuckLine, Unsure} from './MicRow';
import {MomentButtons, MomentView} from './Moments';
import {writeQuote} from './services/quote';
import {speak, stop as stopSpeaking} from './services/speak';
import {isConnected, sampleNote} from './services/voice';
import {SoundBars} from './SoundBars';
import {TypeNote} from './TypeNote';
import {useVoiceNote} from './useVoiceNote';
import {Action, Note, Words} from './Words';
import './styles/app.css';

function spokenLine(moment: Moment): Line | undefined {
  const {step, note, asked, costs, isUnclear, quoteText} = moment;
  const sale = saleAt(moment);
  const deal = dealAt(moment);
  switch (step) {
    case 'start':
    case 'card':
    case 'done':
      return words[step].say;
    case 'readback':
      return sale && words.readback.say(sale.details);
    case 'unclear':
      return words.questions[nextQuestion(note?.details ?? {}) ?? 'product'];
    case 'buyers':
      return sale && (sale.matches.length > 0 ? words.buyers.say(sale.matches) : words.buyers.none(sale, deal?.check));
    case 'ask':
      return asked && words.ask.say(asked, isUnclear, costs);
    case 'costs':
      return deal && words.costs.say(deal.costs);
    case 'cost':
      return deal && words.cost.say(deal);
    case 'quote':
      return deal && quoteText && words.quote.say(words.quote.message(deal, quoteText));
    case 'group': {
      if (!deal?.group) return;
      const [wants, why] = [words.group.wants(deal.group), words.group.why(deal.group)];
      return {hi: `${wants.hi}। ${why.hi}`, en: `${wants.en}. ${why.en}`};
    }
    case 'counter':
      return deal?.counter && words.counter.say(deal.counter);
  }
}

type Props = {
  speaksFirst: boolean;
  /** She opens the landing page from its top, and not with Back */
  onAbout: () => void;
};

export function App({speaksFirst, onAbout}: Props) {
  const [flow, send] = useReducer(flowReducer, firstFlow);
  const micRef = useRef<HTMLButtonElement>(null);
  const momentRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  const now = flow.moments[flow.moments.length - 1];
  const [isWriting, setIsWriting] = useState(false);
  const writing = useRef<AbortController | null>(null);
  const openQuote = async () => {
    const deal = dealAt(now);
    if (isWriting || !deal?.buyer) return;
    const {signal} = (writing.current = new AbortController());
    setIsWriting(true);
    const text = now.quoteText ?? (await writeQuote(deal.details.product, deal.buyer.id, signal));
    setIsWriting(false);
    if (!signal.aborted) send({type: 'makeQuote', text});
  };
  // If she goes on to something else while it is written, the quote doesn't open over it
  useEffect(() => () => writing.current?.abort(), [now]);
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
      const command = now.asked && note.perKg === undefined ? findCommand(now, note.said) : undefined;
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
    if (command.type === 'makeQuote') return void openQuote();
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
  const play = () => say(spokenLine(now));

  useEffect(() => {
    const isSilent = flow.wentBack || (now.step === 'start' && !speaksFirst);
    const line = isSilent ? undefined : spokenLine(now);
    if (line) speak(line);
    return stopSpeaking;
  }, [now, flow.wentBack, speaksFirst]);

  // A new step starts from its top
  useEffect(() => {
    stepRef.current!.scrollTop = 0;
  }, [now, isStuck, isUnsure]);

  // When the button she used goes away, the keyboard goes on from the new step or the microphone
  useEffect(() => {
    if (!flow.hasTapped || document.activeElement !== document.body) return;
    const next = isNewNote ? micRef.current : momentRef.current;
    next?.focus({preventScroll: true});
  }, [now, flow.hasTapped, isNewNote]);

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
  const useSample = () => {
    voice.cancel();
    send({type: 'listen'});
    send({type: 'heard', note: sampleNote});
  };
  /** A tap on any button turns the microphone off first */
  const choose = (event: FlowEvent) => {
    voice.cancel();
    send(event);
  };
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
  const step = `${flow.moments.length}-${now.step}`;

  return (
    <main className="bb-page">
      <div className="bb-top">
        <Text type="supporting">{words.sampleData}</Text>
        <Link href="#" hasUnderline onClick={onAbout}>{words.about}</Link>
      </div>

      <div className="bb-step" aria-live="polite" ref={stepRef}>
        {isUnsure && <Unsure line={unsureAbout.line} said={unsureAbout.said} />}
        {problem && <Stuck voice={voice} line={problem} onSample={now.asked ? undefined : useSample} />}
        {/* The three buyers arrive one by one, so their step doesn't fade in as a whole. When a whole note failed,
            the reason takes the place of the question. */}
        <div key={step} className={shown.step === 'buyers' ? 'bb-moment' : 'bb-moment bb-enter'} hidden={problem && isNewNote} tabIndex={-1} ref={momentRef}>
          <MomentView
            moment={shown}
            before={flow.moments.at(-2)}
            onChoose={shown === now ? (buyer) => choose({type: 'choose', buyer}) : undefined}
          />
          {isListening && voice.isNote && <SoundBars recording={voice.recording} count={17} />}
        </div>
      </div>

      <div className="bb-dock bb-dark">
        <div key={step} className="bb-buttons">
          <MomentButtons
            moment={now}
            main={nextEvent}
            send={choose}
            onSpeak={startNote}
            onOpenQuote={() => {
              voice.cancel();
              void openQuote();
            }}
            isWriting={isWriting}
          />
          {offersSample && (
            <Action line={words.listening.useSample} variant={hasService === false ? 'primary' : undefined} onClick={useSample} />
          )}
        </div>
        {canType && typesSince !== undefined && (
          <TypeNote
            // A new step has an empty field. After a failed try her text is still there.
            key={messages}
            isHidden={isListening}
            isNumber={asked !== undefined && asked !== 'product'}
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
          left={<Listen line={now.step === 'start' || now.step === 'quote' ? words.quote.listen : undefined} onClick={play} />}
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
