import {useReducer} from 'react';
import {ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import {firstFlow, flowReducer} from './flow';
import {Mic} from './Mic';
import {stop} from './services/speak';
import './styles/chat.css';

export function App() {
  const [flow, send] = useReducer(flowReducer, firstFlow);
  const now = flow.moments[flow.moments.length - 1];
  const isListening = now.step === 'listening';
  const isFirstScreen = flow.moments.slice(1).every((moment) => moment.step === 'listening');

  const tapMic = () => {
    stop();
    send({type: isListening ? 'back' : 'listen'});
  };

  const mic = (
    <div className="bb-dock">
      {isFirstScreen && (
        // Hidden, not removed, so the microphone doesn't move under her finger
        <div className="bb-hint" style={{visibility: flow.hasTapped ? 'hidden' : 'visible'}}>
          <Text weight="semibold"><span lang="hi">{words.mic.hint.hi}</span></Text>
          <Text color="secondary">{words.mic.hint.en}</Text>
        </div>
      )}
      <Mic isListening={isListening} onClick={tapMic} />
    </div>
  );

  return (
    <main className={isFirstScreen ? 'bb-page bb-first' : 'bb-page'}>
      <div className="bb-top">
        <Text type="supporting">{words.sampleData}</Text>
      </div>
      <ChatLayout className="bb-chat" scrollButton={null} composer={mic}>
        <ChatMessageList>
          <ChatMessage sender="assistant">
            <ChatMessageBubble variant="ghost" width="100%">
              <Heading level={1} textWrap="balance"><span lang="hi">{words.start.show.hi}</span></Heading>
              <Text as="p" color="secondary">{words.start.show.en}</Text>
            </ChatMessageBubble>
          </ChatMessage>
        </ChatMessageList>
      </ChatLayout>
    </main>
  );
}
