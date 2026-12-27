import {Button} from '@astryxdesign/core/Button';
import {ChatMessage, ChatMessageBubble} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
import {Phone} from './Phone';
import {Words} from './Words';
import './styles/landing.css';

const {landing} = words;

export function Landing() {
  return (
    <main className="bb-landing">
      <section className="bb-hero">
        <div className="bb-pitch">
          <Heading level={1} type="display-2" weight="bold" textWrap="balance">{landing.title}</Heading>
          <Text as="p" display="block" size="lg">{landing.sentence}</Text>
          <Button label={landing.tryDemo} href="#demo" variant="primary" size="lg" />
          <Text as="p" display="block" type="supporting">{landing.demoNote}</Text>
        </div>
        <Phone label={landing.phone}>
          <ChatMessage sender="user">
            <ChatMessageBubble>
              <Words line={landing.voiceNote} />
            </ChatMessageBubble>
          </ChatMessage>
          <ChatMessage sender="assistant">
            <ChatMessageBubble>
              <Words line={words.cost.say} size="lg" weight="bold" />
            </ChatMessageBubble>
          </ChatMessage>
        </Phone>
      </section>
    </main>
  );
}
