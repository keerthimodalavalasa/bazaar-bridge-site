// Records from the real microphone.

export type Recording = {
  track: MediaStreamTrack;
  /** Five numbers from 0 to 1: how loud she is now, from low to high sounds */
  levels: () => number[];
  /** How loud everything is together, from 0 to 1 */
  loudness: () => number;
  /** Turns the microphone off and drops the clip */
  stop: () => void;
  /** Turns the microphone off and gives the clip */
  finish: () => Promise<Blob>;
};

export async function startRecording(): Promise<Recording> {
  // Without automatic gain, sounds far away stay quieter than her voice
  const stream = await navigator.mediaDevices.getUserMedia({audio: {autoGainControl: false}});
  const recorder = new MediaRecorder(stream);
  const clip = new Promise<Blob>((resolve) => {
    recorder.addEventListener('dataavailable', (event) => resolve(event.data), {once: true});
  });
  recorder.start();

  const audio = new AudioContext();
  const analyser = audio.createAnalyser();
  analyser.fftSize = 512;
  audio.createMediaStreamSource(stream).connect(analyser);
  const sound = new Uint8Array(analyser.frequencyBinCount);
  const wave = new Float32Array(analyser.fftSize);

  let isOver = false;
  const stop = () => {
    if (isOver) return;
    isOver = true;
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach((track) => track.stop());
    void audio.close();
  };

  return {
    track: stream.getAudioTracks()[0],
    levels: () => {
      analyser.getByteFrequencyData(sound);
      // The first 40 of these cover a speaking voice
      return [0, 8, 16, 24, 32].map((from) => {
        const part = sound.subarray(from, from + 8);
        return part.reduce((sum, value) => sum + value, 0) / part.length / 255;
      });
    },
    loudness: () => {
      analyser.getFloatTimeDomainData(wave);
      return Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length);
    },
    stop,
    finish: () => {
      stop();
      return clip;
    },
  };
}
