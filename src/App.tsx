import {lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState} from 'react';
import {ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList} from '@astryxdesign/core/Chat';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {findBuyer} from './data/story';
import {words, type Line} from './data/words';
import {firstFlow, flowReducer, isMessage, type Moment} from './flow';
import {Mic} from './Mic';
import {MomentView} from './Moments';
import {speak, stop as stopSpeaking} from './services/speak';
import {SoundBars} from './SoundBars';
import {useVoiceNote} from './useVoiceNote';
import {Action, Note, Words} from './Words';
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
  const voice = useVoiceNote((result) => send({type: result.status}));
  const micRef = useRef<HTMLButtonElement>(null);
  const newestRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement>(null);

  const now = flow.moments[flow.moments.length - 1];
  // The cost check stays the newest message while its quote is open
  const newest = now.step === 'listening' ? -1 : flow.moments.findLastIndex(isMessage);
  const isListening = now.step === 'listening';
  const isRefused = voice.phase === 'refused';
  const isFirstScreen = flow.moments.slice(1).every((moment) => moment.step === 'listening');

  const play = () => {
    const line = spokenLine(now);
    if (line) speak(line.hi, 'hi');
  };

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
    if (!message || message.offsetHeight <= room) return;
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

  const startSpeaking = () => {
    send({type: 'listen'});
    void voice.start();
  };
  const cancel = () => {
    voice.cancel();
    send({type: 'back'});
  };
  const tapMic = () => {
    if (!isListening || isRefused) startSpeaking();
    else if (voice.phase === 'asking') cancel();
    else void voice.stop();
  };

  const note = voice.phase === 'sample' ? words.listening.sampleNote : words.listening.note;
  const dock = (
    <div className="bb-dock">
      {(isFirstScreen || isListening) && (
        // It keeps its height, so the microphone doesn't move under her finger
        <div className="bb-hint">
          {!flow.hasTapped && <Words line={words.mic.hint} weight="semibold" />}
          {isListening && !isRefused && <Note line={voice.phase === 'working' ? words.listening.working : note} />}
        </div>
      )}
      <div className="bb-row">
        <div>{isListening && <Action line={words.listening.cancel} variant="ghost" onClick={cancel} />}</div>
        <Mic isListening={isListening && !isRefused} onClick={tapMic} ref={micRef} />
        <div className="bb-time">
          {isListening && !isRefused && (
            <>
              {voice.recording && <SoundBars recording={voice.recording} />}
              <Text size="lg" hasTabularNumbers>{`0:${String(voice.seconds).padStart(2, '0')}`}</Text>
            </>
          )}
        </div>
      </div>
      {isFirstScreen && (
        <div style={{visibility: isListening ? 'hidden' : 'visible'}}>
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
                  send={send}
                  onSpeak={startSpeaking}
                  onPlay={play}
                  onOpenQuote={openQuote}
                  quoteFailed={quoteStatus === 'failed'}
                  quoteButtonRef={quoteButtonRef}
                />
              </div>
            ),
          )}
          {isRefused && (
            <div className="bb-enter">
              <ChatMessage sender="assistant">
                <ChatMessageBubble width="100%">
                  <Words line={words.listening.refused} size="lg" weight="semibold" />
                </ChatMessageBubble>
                <div className="bb-buttons">
                  <Action line={words.listening.useSample} variant="primary" onClick={voice.startSample} />
                </div>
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
            onSend={() => send({type: 'send'})}
            onChange={startSpeaking}
            onClose={() => send({type: 'back'})}
          />
        </Suspense>
      )}
    </main>
  );
}
