# Progress

One line for each finished step: the step, the date, and anything left open.

- Step 1, the project runs: 2026-12-27. Meena speaks Hindi, the buyer reads English. Nothing left open.
- Step 2, start screen and microphone: 2026-12-27. The first screen has the text and microphone in the middle, as Keerthi asked. Open: a Hindi speaker must check src/data/words.ts.
- Step 3, listening, read-back and unclear note: 2026-12-27. It also stops by itself after she goes quiet, as Keerthi asked (5 seconds since the change below). Open: Hindi words need a check, not tested on a real phone, and Keerthi wants to choose the options by voice (not decided yet).
- Step 4, product card and three buyers: 2026-12-27. Open: Hindi words need a check, not tested on a real phone.
- Step 5, cost check and quote: 2026-12-27. Open: Hindi words need a check, not tested on a real phone.
- Step 6, group order: 2026-12-27. Open: Hindi words need a check, not tested on a real phone.
- Step 7, counter-offer: 2026-12-27. Keerthi asked to go on without an ok after each step, so she has not looked at steps 7 to 9 yet. Open: Hindi words need a check.
- Step 8, landing page, parts 1 and 2: 2026-12-27.
- Step 9, final check: 2026-12-27. All automatic checks pass. Open, needs people: the whole story three times in a row, a Hindi speaker reads src/data/words.ts, a real microphone, a real phone and a screen reader.
- Step 10, push to GitHub: not pushed yet. Needs the repository address and a clear yes.
- Change after step 9: 2026-12-27. Keerthi asked for the microphone at every step. She taps it and speaks, and 5 seconds after she stops the page does what the main button does. It does not understand the words: a "no" also goes on. Real voice choices need the speech service (Sarvam or Chrome), and the team has not decided that.
- Voice fix: 2026-12-30. The page reads aloud only in Hindi. On a computer without a Hindi voice, Chrome gets it from the internet: the first line can take about 10 seconds, and sometimes it does not come. Adding the Hindi voice in Windows avoids this. All automatic checks ran again and pass. Open: not heard by a person yet.
- Voice choices: 2026-12-30. Keerthi asked for spoken instructions to be followed. After the first note, the page now finds the button she says, asks again when it isn't clear, and shows what it heard. It uses the browser's own speech recognition, with no key. On this computer Chrome downloads Hindi once (about 6 minutes in a test) and then understands without internet. Without that download this needs good internet, and the voice goes to the browser's maker. The first note still gives the sample. The team's own speech service can replace `src/services/hear.ts` through a server route. Open: a real person's voice, a real phone, and a Hindi speaker for the new lines.
