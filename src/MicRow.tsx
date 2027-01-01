// The microphone with Cancel on its left and the time on its right. The chat and the quote sheet both use it.
import type {ReactNode, Ref} from 'react';
import {Text} from '@astryxdesign/core/Text';
import {words, type Line} from './data/words';
import {Mic} from './Mic';
import {SoundBars} from './SoundBars';
import type {VoiceNote} from './useVoiceNote';
import {Action, Note, Words} from './Words';

type RowProps = {
  voice: VoiceNote;
  onTap: () => void;
  onCancel: () => void;
  /** What is on the left while nobody speaks */
  left?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
};

export function MicRow({voice, onTap, onCancel, left, ref}: RowProps) {
  const isListening = voice.isOn && voice.phase !== 'stuck';
  return (
    <div className="bb-row">
      <div>{voice.isOn ? <Action line={words.listening.cancel} variant="ghost" onClick={onCancel} /> : left}</div>
      <Mic isListening={isListening} onClick={onTap} ref={ref} />
      <div className="bb-time">
        {isListening && (
          <>
            {voice.recording && <SoundBars recording={voice.recording} />}
            <Text size="lg" hasTabularNumbers>{`0:${String(voice.seconds).padStart(2, '0')}`}</Text>
          </>
        )}
      </div>
    </div>
  );
}

/** One honest line about what happens to her words, or the words themselves as they arrive */
export function MicNote({voice}: {voice: VoiceNote}) {
  if (!voice.isOn || voice.phase === 'stuck') return null;
  const {working, goesOn, sent, onDevice, online, heard} = words.listening;
  if (voice.said) return <Note line={heard(voice.said.slice(-60))} />;
  if (voice.phase === 'working') return <Note line={working} />;
  if (voice.said !== null) return <Note line={voice.isOffline ? onDevice : online} />;
  return <Note line={voice.isNote ? sent : goesOn} />;
}

/** She spoke, but it isn't clear which button she means */
export function Unsure({line, said}: {line: Line; said: string}) {
  return (
    <div className="bb-lines" role="status">
      <Words line={line} size="lg" weight="semibold" />
      {said && <Note line={words.listening.heard(said)} />}
    </div>
  );
}

/** Why the microphone or the service didn't work. A number can still be typed. */
export function stuckLine({problem, isNote}: VoiceNote, needsNumber: boolean): Line {
  const {noService, noMicrophone, useButtons, typeNumber} = words.listening;
  if (needsNumber) return typeNumber;
  if (problem === 'service') return noService;
  return isNote ? noMicrophone : useButtons;
}

/** It says what is wrong. Only a whole note can go on with the sample, and only when she taps it. */
export function Stuck({voice, line, onSample}: {voice: VoiceNote; line: Line; onSample?: () => void}) {
  return (
    <div className="bb-buttons" role="status">
      <Words line={line} size="lg" weight="semibold" />
      {voice.isNote && onSample && <Action line={words.listening.useSample} variant="primary" onClick={onSample} />}
    </div>
  );
}
