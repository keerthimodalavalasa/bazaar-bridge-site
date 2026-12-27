// The microphone with Cancel on its left and the time on its right. The chat and the quote sheet both use it.
import type {ReactNode, Ref} from 'react';
import {Text} from '@astryxdesign/core/Text';
import {words} from './data/words';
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
  const isListening = voice.isOn && voice.phase !== 'refused';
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

/** One honest line about what happens to her words. After the first note they only move the story on. */
export function MicNote({voice, isFirstNote}: {voice: VoiceNote; isFirstNote: boolean}) {
  if (!voice.isOn || voice.phase === 'refused') return null;
  const {working, goesOn, sampleNote, note} = words.listening;
  if (voice.phase === 'working') return <Note line={working} />;
  if (!isFirstNote) return <Note line={goesOn} />;
  return <Note line={voice.phase === 'sample' ? sampleNote : note} />;
}

export function MicRefused({voice, isMain}: {voice: VoiceNote; isMain: boolean}) {
  return (
    <div className="bb-buttons" role="status">
      <Words line={words.listening.refused} size="lg" weight="semibold" />
      <Action
        line={words.listening.useSample}
        variant={isMain ? 'primary' : 'secondary'}
        onClick={voice.startSample}
      />
    </div>
  );
}
