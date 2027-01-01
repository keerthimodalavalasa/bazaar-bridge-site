import {useState} from 'react';
import {TextInput} from '@astryxdesign/core/TextInput';
import {words} from './data/words';
import {Action} from './Words';

type Props = {
  /** It keeps its place while she speaks, so the microphone doesn't move */
  isHidden: boolean;
  /** Once she types, the field stays open for the next questions */
  isOpen: boolean;
  onOpen: () => void;
  /** The answer is a number, so a phone shows the number pad */
  isNumber: boolean;
  /** An example of a whole note. An answer to one question needs none. */
  example?: string;
  onSend: (text: string) => void;
};

/** A typed note, for people who can't use a microphone. It is understood in the same way as a spoken one. */
export function TypeNote({isHidden, isOpen, onOpen, isNumber, example, onSend}: Props) {
  const [hasJustOpened, setHasJustOpened] = useState(false);
  const [text, setText] = useState('');
  const {open, send} = words.typing;
  const submit = () => text.trim() && onSend(text.trim());

  return (
    <div className="bb-type" style={{visibility: isHidden ? 'hidden' : 'visible'}}>
      {!isOpen ? (
        <Action
          line={open}
          variant="ghost"
          onClick={() => {
            setHasJustOpened(true);
            onOpen();
          }}
        />
      ) : (
        <>
          <TextInput
            label={open.hi}
            placeholder={example}
            value={text}
            onChange={setText}
            onEnter={submit}
            inputMode={isNumber ? 'decimal' : 'text'}
            enterKeyHint="send"
            autoComplete="off"
            size="lg"
            width="100%"
            hasAutoFocus={hasJustOpened}
          />
          <Action line={send} variant="primary" onClick={submit} isDisabled={!text.trim()} />
        </>
      )}
    </div>
  );
}
