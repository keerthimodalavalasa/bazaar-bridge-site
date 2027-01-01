import {Button, type ButtonProps} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Text, type TextProps} from '@astryxdesign/core/Text';
import type {Line} from './data/words';

/** Her language first and large, English small under it */
export function Words({line, size, weight}: {line: Line; size?: TextProps['size']; weight?: TextProps['weight']}) {
  return (
    <div>
      <Text as="p" display="block" size={size} weight={weight}><span lang="hi">{line.hi}</span></Text>
      <Text as="p" display="block" type="supporting">{line.en}</Text>
    </div>
  );
}

/** What the page asks or tells her at this step, as large as it fits */
export function Ask({line, size = 'long'}: {line: Line; size?: 'short' | 'long' | 'title'}) {
  return (
    <div className={`bb-ask bb-ask-${size}`}>
      <Heading level={1} textWrap="balance"><span lang="hi">{line.hi}</span></Heading>
      <Text as="p" display="block" type="supporting">{line.en}</Text>
    </div>
  );
}

/** A small line about the demo */
export function Note({line}: {line: Line}) {
  return (
    <div className="bb-note">
      <Text as="p" display="block" type="supporting"><span lang="hi">{line.hi}</span></Text>
      <Text as="p" display="block" type="supporting">{line.en}</Text>
    </div>
  );
}

/** A button in both languages */
export function Action({line, ...props}: {line: Line} & Omit<ButtonProps, 'label' | 'size' | 'children'>) {
  return (
    <Button {...props} label={line.hi} size="lg">
      <span className="bb-action" lang="hi">
        {line.hi}
        <small lang="en">{line.en}</small>
      </span>
    </Button>
  );
}
