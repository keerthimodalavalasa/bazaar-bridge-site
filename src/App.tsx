import {lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState} from 'react';
import {ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList} from '@astryxdesign/core/Chat';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {findBuyer} from './data/story';
import {words, type Line} from './data/words';
import {firstFlow, flowReducer, isMessage, mainEvent, type FlowEvent, type Moment} from './flow';
import {MicNote, MicRefused, MicRow} from './MicRow';
import {MomentView} from './Moments';
import {speak, stop as stopSpeaking} from './services/speak';
import {useVoiceNote} from './useVoiceNote';
import {Action, Words} from './Words';
import './styles/chat.css';

const loadQuoteSheet = () => import('./QuoteSheet');
const QuoteSheet = lazy(() => loadQuoteSheet().then((file) => ({default: file.QuoteSheet})));

function spokenLine({step, buyer}: Moment): Line | undefined {
  switch (step) {
    case 'start':
    case 'readback':
    case 'unclear':
    case 'card':
    case 'buyers':
    case 'cost':
    case 'done':
    case 'group':
    case 'counter':
      return words[step].say;
    case 'quote':
      return words.quote.say(findBuyer(buyer).kgPerWeek);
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
  const openQuote = async () => {
    try {
      await loadQuoteSheet();
      setQuoteStatus('ready');
      send({type: 'makeQuote'});
    } catch {
      setQuoteStatus('failed');
    }
  };
  // From the read-back on, speaking does what the main button does. It can't tell "yes" from "no" yet:
  // that needs the speech service.
  const nextEvent = mainEvent(flow);
  const voice = useVoiceNote((result) => {
    if (now.step === 'listening') send({type: result.status});
    else if (result.status === 'heard' && nextEvent?.type === 'makeQuote') void openQuote();
    else if (result.status === 'heard' && nextEvent) send(nextEvent);
  });
  const isRefused = voice.phase === 'refused';
  const isFirstScreen = flow.moments.slice(1).every((moment) => moment.step === 'listening');

  const say = (line?: Line) => {
    voice.cancel(); // so the microphone doesn't hear the page
    if (line) speak(line.hi, 'hi');
  };
  const play = () => say(spokenLine(now));

  useEffect(() => {
    const isSilent = flow.wentBack || (now.step === 'start' && !speaksFirst);
    const line = isSilent ? undefined : spokenLine(now);
    if (line) speak(line.hi, 'hi');
    return stopSpeaking;
  }, [now, flow.wentBack, speaksFirst]);

  // Show the end of the chat. A message taller than the screen starts from its top.
  useEffect(() => {
    const chat = pageRef.current!.querySelector('.bb-chat')!;
    const message = newestRef.current;
    chat.scrollTop = chat.scrollHeight;
    // Astryx leaves 40px free above the microphone
    const room = chat.clientHeight - chat.lastElementChild!.clientHeight - 40;
    if (isRefused || !message || message.offsetHeight <= room) return;
    // Astryx follows the end of the chat until it hears a scroll up, so it hears one now
    chat.dispatchEvent(new Event('scroll'));
    message.scrollIntoView({block: 'start'});
    chat.dispatchEvent(new Event('scroll'));
  }, [now, isRefused]);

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
  /** A tap on any button turns the microphone off first */
  const choose = (event: FlowEvent) => {
    voice.cancel();
    send(event);
  };
  const cancel = () => choose({type: 'back'});
  const tapMic = () => {
    stopSpeaking();
    if (voice.phase === 'recording' || voice.phase === 'sample') void voice.stop();
    else if (voice.isOn && !isRefused) cancelSpeaking();
    else if (nextEvent) void voice.start();
    else startNote();
  };
  const cancelSpeaking = () => {
    if (now.step === 'listening') cancel();
    else voice.cancel();
  };

  const dock = (
    <div className="bb-dock">
      {(isFirstScreen || (voice.isOn && now.step !== 'quote')) && (
        // It keeps its height, so the microphone doesn't move under her finger
        <div className="bb-hint">
          {!flow.hasTapped && <Words line={words.mic.hint} weight="semibold" />}
          <MicNote voice={voice} isFirstNote={now.step === 'listening'} />
        </div>
      )}
      <MicRow voice={voice} onTap={tapMic} onCancel={cancelSpeaking} ref={micRef} />
      {isFirstScreen && (
        <div style={{visibility: voice.isOn ? 'hidden' : 'visible'}}>
          <Action line={words.start.tryUnclear} variant="ghost" onClick={() => send({type: 'unclear'})} />
        </div>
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
                  send={choose}
                  onSpeak={startNote}
                  onPlay={play}
                  onSay={say}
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
          {isRefused && now.step !== 'quote' && (
            <div className="bb-enter">
              <ChatMessage sender="assistant">
                <ChatMessageBubble width="100%">
                  <MicRefused voice={voice} isMain={now.step === 'listening'} />
                </ChatMessageBubble>
              </ChatMessage>
            </div>
          )}
        </ChatMessageList>
      </ChatLayout>
      {quoteStatus === 'ready' && (
        <Suspense fallback={null}>
          <QuoteSheet
            isOpen={now.step === 'quote'}
            buyer={findBuyer(now.buyer)}
            returnFocusRef={returnFocusRef}
            onListen={play}
            onSend={() => choose({type: 'send'})}
            onChange={startNote}
            onClose={cancel}
            voice={voice}
            onTapMic={tapMic}
            onCancelSpeaking={cancelSpeaking}
          />
        </Suspense>
      )}
    </main>
  );
}
