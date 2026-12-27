// A stand-in for the real voice: the browser reads the words aloud.
// If the device has no voice for the language, it stays silent. The words are still on the screen.

export function stop() {
  window.speechSynthesis?.cancel();
}

export function speak(text: string, lang: 'hi' | 'en') {
  const synth = window.speechSynthesis;
  if (!synth) return;
  stop();
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  // The list can be empty at first. Then the browser picks a voice from the language.
  if (voices.length > 0 && !voice) return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = `${lang}-IN`;
  if (voice) line.voice = voice;
  synth.speak(line);
}
