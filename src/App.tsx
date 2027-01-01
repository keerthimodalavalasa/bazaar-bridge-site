import {lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState} from 'react';
import {ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList} from '@astryxdesign/core/Chat';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {findCommand, type Command} from './commands';
import {words, type Line} from './data/words';
import {dealAt, firstFlow, flowReducer, isMessage, mainEvent, type FlowEvent, type Moment} from './flow';
import {nextQuestion} from './logic/note';
import {MicNote, MicRow, Stuck, stuckLine, Unsure} from './MicRow';
import {MomentView} from './Moments';
import {speak, stop as stopSpeaking} from './services/speak';
import {isConnected, sampleNote} from './services/voice';
import {TypeNote} from './TypeNote';
import {useVoiceNote} from './useVoiceNote';
import {Action, Note, Words} from './Words';
import './styles/chat.css';

const loadQuoteSheet = () => import('./QuoteSheet');
const QuoteSheet = lazy(() => loadQuoteSheet().then((file) => ({default: file.QuoteSheet})));

function spokenLine(moment: Moment): Line | undefined {
  const {step, note} = moment;
  const deal = dealAt(moment);
  switch (step) {
    case 'start':
    case 'card':
    case 'done':
      return words[step].say;
    case 'readback':
      return deal && words.readback.say(deal.details);
    case 'unclear':
      return words.questions[nextQuestion(note?.details ?? {}) ?? 'product'];
    case 'buyers':
      return deal && (deal.matches.length > 0 ? words.buyers.say(deal.matches) : words.buyers.none(deal));
    case 'cost':
      return deal && words.cost.say(deal);
    case 'quote':
      return deal && words.quote.say(deal);
    case 'group': {
      if (!deal?.group) return;
      const [wants, why] = [words.group.wants(deal.group), words.group.why(deal.group)];
      return {hi: `${wants.hi}। ${why.hi}`, en: `${wants.en}. ${why.en}`};
    }
    case 'counter':
      return deal && words.counter.say(deal.counter);
  }
}

export function App({speaksFirst}: {speaksFirst: boolean}) {
  const [flow, send] = useReducer(flowReducer, firstFlow);
  const micRef = useRef<HTMLButtonElement>(null);
  const newestRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement>(null);

  const now = flow.moments[flow.moments.length - 1];
  // The cost check stays the newest message while its quote is open
  const newest = now.step === 'listening' ? -1 : flow.moments.findLastIndex(isMessage);
  const [quoteStatus, setQuoteStatus] = useState<'notLoaded' | 'failed' | 'ready'>('notLoaded');
  // The quote belongs to the last cost check, and keeps it while the sheet closes
  const costMoment = flow.moments.findLast(({step}) => step === 'cost');
  const quoteDeal = costMoment && dealAt(costMoment);
  const openQuote = async () => {
    try {
      await loadQuoteSheet();
      setQuoteStatus('ready');
      send({type: 'makeQuote'});
    } catch {
      setQuoteStatus('failed');
    }
  };
  // The message where her words weren't clear, and the one where she wanted another price
  const [unsureAbout, setUnsureAbout] = useState<{moment: Moment; said: string; line: Line}>();
  const [anotherAt, setAnotherAt] = useState<Moment>();
  const askAgain = (said: string, isOffline: boolean) => {
    if (!said && !isOffline) return words.listening.noWords;
    const matches = dealAt(now)?.matches ?? [];
    return now.step === 'buyers' && matches.length > 1 ? words.buyers.which(matches) : words.listening.unsure;
  };

  // From the read-back on, she can say the button she wants. In a browser that can't turn speech into words,
  // speaking does what the main button does.
  const nextEvent = mainEvent(flow);
  const voice = useVoiceNote({
    asked: now.note && nextQuestion(now.note.details),
    onNote: (note) => send({type: 'heard', note}),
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
    if (command.type === 'another') return giveAnother();
    if (command.type === 'listen') return startNote();
    if (command.type === 'makeQuote') return void openQuote();
    send(command);
  }
  const isStuck = voice.phase === 'stuck';
  const isUnsure = unsureAbout?.moment === now && !voice.isOn;
  const unsure = isUnsure && <Unsure line={unsureAbout.line} said={unsureAbout.said} />;
  const isFirstScreen = flow.moments.slice(1).every((moment) => moment.step === 'listening');

  // Without a server that has a key, only the sample works, and the first screen says so
  const [hasService, setHasService] = useState<boolean>();
  useEffect(() => {
    void isConnected().then(setHasService);
  }, []);

  // She may not read, so she also hears why it stopped
  const problem = isStuck ? stuckLine(voice) : undefined;
  useEffect(() => {
    if (problem) speak(problem);
  }, [problem]);

  const say = (line?: Line) => {
    voice.cancel(); // so the microphone doesn't hear the page
    if (line) speak(line);
  };
  const play = () => say(spokenLine(now));
  const giveAnother = () => {
    setAnotherAt(now);
    const deal = dealAt(now);
    if (deal) say(words.counter.onlyThis(deal.counter));
  };

  useEffect(() => {
    const isSilent = flow.wentBack || (now.step === 'start' && !speaksFirst);
    const line = isSilent ? undefined : spokenLine(now);
    if (line) speak(line);
    return stopSpeaking;
  }, [now, flow.wentBack, speaksFirst]);

  // Show the end of the chat. A message taller than the screen starts from its top.
  useEffect(() => {
    const chat = pageRef.current!.querySelector('.bb-chat')!;
    const message = newestRef.current;
    chat.scrollTop = chat.scrollHeight;
    // Astryx leaves 40px free above the microphone
    const room = chat.clientHeight - chat.lastElementChild!.clientHeight - 40;
    if (isStuck || isUnsure || !message || message.offsetHeight <= room) return;
    // Astryx follows the end of the chat until it hears a scroll up, so it hears one now
    chat.dispatchEvent(new Event('scroll'));
    message.scrollIntoView({block: 'start'});
    chat.dispatchEvent(new Event('scroll'));
  }, [now, isStuck, isUnsure]);

  // When the button she used goes away, the keyboard goes on from the new message or the microphone
  useEffect(() => {
    if (!flow.hasTapped || document.activeElement !== document.body) return;
    const next = isFirstScreen ? micRef.current : (newestRef.current ?? micRef.current);
    next?.focus({preventScroll: true});
  }, [now, flow.hasTapped, isFirstScreen]);

  // After the sheet closes, the keyboard goes on from its button, or from what replaced it
  const quoteButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useMemo(
    () => ({
      get current() {
        return quoteButtonRef.current ?? newestRef.current ?? micRef.current;
      },
    }),
    [],
  );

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

  const takesNote = now.step === 'start' || now.step === 'listening' || now.step === 'unclear';

  const dock = (
    <div className="bb-dock">
      {!isStuck && (isFirstScreen || (voice.isOn && now.step !== 'quote')) && (
        // It keeps its height, so the microphone doesn't move under her finger
        <div className="bb-hint">
          {isFirstScreen && (
            <div style={{visibility: voice.isOn ? 'hidden' : 'visible'}}>
              <Words line={words.mic.hint} weight="semibold" />
            </div>
          )}
          <MicNote voice={voice} />
          {now.step === 'start' && hasService !== undefined && (
            <Note line={hasService ? words.listening.sent : words.listening.notConnected} />
          )}
        </div>
      )}
      <MicRow voice={voice} onTap={tapMic} onCancel={cancelSpeaking} ref={micRef} />
      {/* Typing needs the service too, so without it the sample is here instead */}
      {takesNote && hasService === false && !voice.isOn && (
        <Action line={words.listening.useSample} variant="ghost" onClick={useSample} />
      )}
      {takesNote && hasService !== false && (
        <TypeNote
          // A new message starts with an empty field. After a failed try her text is still there.
          key={flow.moments.filter(isMessage).length}
          isHidden={voice.isOn && !isStuck}
          example={now.step === 'unclear' ? undefined : words.typing.example}
          onSend={typeNote}
        />
      )}
    </div>
  );

  return (
    <main className={isFirstScreen ? 'bb-page bb-first' : 'bb-page'} ref={pageRef}>
      <div className="bb-top">
        <Text type="supporting">{words.sampleData}</Text>
        <Link href="#">{words.about}</Link>
      </div>
      <ChatLayout className="bb-chat" scrollButton={null} composer={dock}>
        <ChatMessageList>
          {flow.moments.map((moment, i) =>
            !isMessage(moment) ? null : (
              <div
                key={`${i}-${moment.step}`}
                // The three buyers arrive one by one, so their message doesn't fade in as a whole
                className={moment.step === 'buyers' ? 'bb-moment' : 'bb-enter bb-moment'}
                tabIndex={-1}
                ref={i === newest ? newestRef : undefined}>
                <MomentView
                  moment={moment}
                  isNewest={i === newest}
                  main={nextEvent}
                  send={choose}
                  onSpeak={startNote}
                  onPlay={play}
                  onAnother={giveAnother}
                  wantsAnother={moment === anotherAt}
                  onOpenQuote={() => {
                    voice.cancel();
                    return openQuote();
                  }}
                  quoteFailed={quoteStatus === 'failed'}
                  quoteButtonRef={quoteButtonRef}
                />
              </div>
            ),
          )}
          {unsure && now.step !== 'quote' && (
            <div className="bb-enter">
              <ChatMessage sender="assistant">
                <ChatMessageBubble width="100%">{unsure}</ChatMessageBubble>
              </ChatMessage>
            </div>
          )}
          {isStuck && now.step !== 'quote' && (
            <div className="bb-enter">
              <ChatMessage sender="assistant">
                <ChatMessageBubble width="100%">
                  <Stuck voice={voice} onSample={useSample} />
                </ChatMessageBubble>
              </ChatMessage>
            </div>
          )}
        </ChatMessageList>
      </ChatLayout>
      {quoteStatus === 'ready' && quoteDeal && (
        <Suspense fallback={null}>
          <QuoteSheet
            isOpen={now.step === 'quote'}
            deal={quoteDeal}
            returnFocusRef={returnFocusRef}
            onListen={play}
            onSend={() => choose({type: 'send'})}
            onChange={startNote}
            onClose={cancel}
            voice={voice}
            onTapMic={tapMic}
            onCancelSpeaking={cancelSpeaking}
            unsure={unsure}
          />
        </Suspense>
      )}
    </main>
  );
}
