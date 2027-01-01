import {useState} from 'react';
import {TextInput} from '@astryxdesign/core/TextInput';
import {words} from './data/words';
import {Action} from './Words';

type Props = {
  /** While she speaks, or while her note is understood */
  isHidden: boolean;
  /** The answer is a number, so a phone shows the number pad */
  isNumber: boolean;
  /** An example of a whole note. An answer to one question needs none. */
  example?: string;
  /** She has just tapped "Type instead" */
  hasAutoFocus: boolean;
  onSend: (text: string) => void;
};

/** A typed note, for people who can't use a microphone. It is understood in the same way as a spoken one. */
export function TypeNote({isHidden, isNumber, example, hasAutoFocus, onSend}: Props) {
  const [text, setText] = useState('');
  const {open, send} = words.typing;
  const submit = () => text.trim() && onSend(text.trim());

  return (
    <div className="bb-type bb-light" hidden={isHidden}>
      <TextInput
        label={open.hi}
        description={example}
        value={text}
        onChange={setText}
        onEnter={submit}
        inputMode={isNumber ? 'decimal' : 'text'}
        enterKeyHint="send"
        autoComplete="off"
        size="lg"
        width="100%"
        hasAutoFocus={hasAutoFocus}
      />
      <Action line={send} variant="primary" onClick={submit} isDisabled={!text.trim()} />
    </div>
  );
}
