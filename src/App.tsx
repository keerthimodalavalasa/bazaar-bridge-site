// Setup check page. Step 2 of the guide replaces this file with the real first screen.
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {ChatMessage, ChatMessageBubble, ChatMessageList} from '@astryxdesign/core/Chat';
import {Heading} from '@astryxdesign/core/Heading';
import {VStack} from '@astryxdesign/core/VStack';
import {Text} from '@astryxdesign/core/Text';
import {story} from './data/story';
import {checkStory} from './data/story.check';

const problems = checkStory();

export function App() {
  const {seller, costs} = story;
  return (
    <VStack gap={4} padding={4} style={{maxInlineSize: 480, marginInline: 'auto'}}>
      <Heading level={1}>Bazaar Bridge</Heading>
      <Text>Setup works. Tell Claude Code: ok, next step.</Text>

      {problems.length > 0 ? (
        <Banner status="error" title="The sample numbers do not add up" description={problems.join('. ')} />
      ) : (
        <Banner status="success" title="The sample numbers add up" />
      )}

      <ChatMessageList>
        <ChatMessage sender="user">
          <ChatMessageBubble>
            {`I make ${seller.product.toLowerCase()}, ${seller.kgPerWeek} kg a week, ₹${seller.pricePerKg} per kg.`}
          </ChatMessageBubble>
        </ChatMessage>
        <ChatMessage sender="assistant">
          <ChatMessageBubble>{`You earn ₹${costs.profitPerKg} on every kg.`}</ChatMessageBubble>
        </ChatMessage>
      </ChatMessageList>

      <Button label="Normal button: green" variant="primary" size="lg" />

      <button type="button" className="bb-mic" aria-label="Microphone sample, does nothing yet">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </button>
      <Text>Only the microphone is yellow.</Text>
    </VStack>
  );
}
