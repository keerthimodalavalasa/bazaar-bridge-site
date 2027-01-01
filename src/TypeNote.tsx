import {useState} from 'react';
import {TextInput} from '@astryxdesign/core/TextInput';
import {words} from './data/words';
import {Action} from './Words';

type Props = {
  /** It keeps its place while she speaks, so the microphone doesn't move */
  isHidden: boolean;
  /** An example of a whole note. An answer to one question needs none. */
  example?: string;
  onSend: (text: string) => void;
};

/** A typed note, for people who can't use a microphone. It is understood in the same way as a spoken one. */
export function TypeNote({isHidden, example, onSend}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const {open, send} = words.typing;
  const submit = () => text.trim() && onSend(text.trim());

  return (
    <div className="bb-type" style={{visibility: isHidden ? 'hidden' : 'visible'}}>
      {!isOpen ? (
        <Action line={open} variant="ghost" onClick={() => setIsOpen(true)} />
      ) : (
        <>
          <TextInput
            label={open.hi}
            placeholder={example}
            value={text}
            onChange={setText}
            onEnter={submit}
            enterKeyHint="send"
            autoComplete="off"
            size="lg"
            width="100%"
            hasAutoFocus
          />
          <Action line={send} variant="primary" onClick={submit} isDisabled={!text.trim()} />
        </>
      )}
    </div>
  );
}
