import {Button} from '@astryxdesign/core/Button';
import {ChatMessage, ChatMessageBubble} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import {story} from './data/story';
import {words} from './data/words';
import {LandingMenu} from './LandingMenu';
import {Phone} from './Phone';
import {Words} from './Words';
import './styles/landing.css';

const {landing} = words;
const {how, no, real} = landing;
const quote = words.quote.forBuyer(story.buyers[0]);

function TryDemo() {
  return <Button label={landing.tryDemo} href="#demo" variant="primary" size="lg" />;
}

function HowItWorks() {
  return (
    <section id="how" className="bb-section">
      <Heading level={2} type="display-3" weight="bold">{how.title}</Heading>
      <ol className="bb-steps">
        <li>
          <Heading level={3}>{how.speak}</Heading>
          <Phone label={landing.voiceNote.en}>
            <ChatMessage sender="user">
              <ChatMessageBubble>
                <Words line={landing.voiceNote} />
              </ChatMessageBubble>
            </ChatMessage>
            <span className="bb-mic"><Icon icon="microphone" /></span>
          </Phone>
        </li>
        <li>
          <Heading level={3}>{how.check}</Heading>
          <Phone label={`${landing.sum}. ${words.cost.say.en}`}>
            <ChatMessage sender="assistant">
              <ChatMessageBubble>
                <Text as="p" display="block" size="lg" weight="bold">{landing.sum}</Text>
                <Words line={words.cost.say} />
              </ChatMessageBubble>
            </ChatMessage>
          </Phone>
        </li>
        <li>
          <Heading level={3}>{how.quote}</Heading>
          <Phone label={`${quote.title}. ${quote.rows[2][1]}. ${quote.price[1]}.`}>
            <ChatMessage sender="assistant">
              <ChatMessageBubble>
                <Text as="p" display="block" weight="semibold">{quote.title}</Text>
                <Text as="p" display="block">{quote.rows[2][1]}</Text>
                <Text as="p" display="block" size="lg" weight="bold">{quote.price[1]}</Text>
              </ChatMessageBubble>
            </ChatMessage>
          </Phone>
        </li>
      </ol>
    </section>
  );
}

function BadPrice() {
  return (
    <section id="no" className="bb-no">
      <div className="bb-section">
        <Heading level={2} type="display-3" weight="bold" color="inherit">{no.title}</Heading>
        {[no.bad, no.good].map(({price, result}) => (
          <p key={price}>
            <Text display="block" size="3xl" weight="bold" color="inherit">{price}</Text>
            <Text display="block" size="lg" color="inherit">{result}</Text>
          </p>
        ))}
      </div>
    </section>
  );
}

function WhatIsReal() {
  return (
    <section id="real" className="bb-section">
      <Heading level={2} type="display-3" weight="bold">{real.title}</Heading>
      {real.parts.map(({title, text}) => (
        <div key={title}>
          <Heading level={3}>{title}</Heading>
          <Text as="p" display="block">{text}</Text>
        </div>
      ))}
      <Text as="p" display="block" weight="semibold">{real.team}</Text>
      <TryDemo />
    </section>
  );
}

export function Landing() {
  return (
    <div className="bb-landing">
      <LandingMenu />
      <main>
        <section className="bb-hero">
          <div className="bb-pitch">
            <Heading level={1} type="display-2" weight="bold" textWrap="balance">{landing.title}</Heading>
            <Text as="p" display="block" size="lg">{landing.sentence}</Text>
            <TryDemo />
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
        <HowItWorks />
        <BadPrice />
        <WhatIsReal />
      </main>
    </div>
  );
}
