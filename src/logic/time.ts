// How long it takes her, in minutes: "2 घंटे", "डेढ़ घंटा", "1 घंटा 45 मिनट" or "20 किलो में 5 घंटे".
// Plain code finds it. If it isn't clear, the page asks again.
import {isNumber, KILO, tidy, wordsIn} from './note.ts';

const setOf = (list: string) => new Set(wordsIn(list));
const HOURS = setOf('घंटा, घंटे, घंटों, घण्टा, घण्टे, hour, hours, hr, hrs, h, ghanta, ghante');
const MINUTES = setOf('मिनट, मिनिट, मिनटों, minute, minutes, min, mins, m');
const KILOS = setOf(KILO);
/** A spoken number that the speech service left as a word */
const NUMBERS = new Map(
  Object.entries({
    'एक, one, ek, an': 1, 'दो, two, do': 2, 'तीन, three, teen': 3, 'चार, four, char': 4, 'पाँच, पांच, five, paanch': 5,
    'छह, छः, six, chhe': 6, 'सात, seven, saat': 7, 'आठ, eight, aath': 8, 'नौ, nine': 9, 'दस, ten, das': 10, 'पंद्रह, पन्द्रह, fifteen': 15,
    'बीस, twenty, bees': 20, 'तीस, thirty, tees': 30, 'चालीस, forty': 40, 'पैंतालीस, forty five': 45, 'पचास, fifty': 50,
    'आधा, आधे, half, aadha, adha': 0.5, 'पौन, पौना': 0.75, 'डेढ़, dedh': 1.5, 'ढाई, dhai': 2.5,
  }).flatMap(([names, value]) => names.split(',').map((name) => [tidy(name), value] as const)),
);
/** साढ़े तीन is 3.5, सवा दो is 2.25 and पौने दो is 1.75 */
const SHIFTS = new Map([['साढ़े', 0.5], ['sadhe', 0.5], ['सवा', 0.25], ['sava', 0.25], ['पौने', -0.25], ['paune', -0.25]].map(
  ([word, shift]) => [tidy(word as string), shift as number],
));
const MAX_MINUTES = 7 * 24 * 60;

export function minutesIn(said: string): number | undefined {
  let minutes = 0;
  let kilos: number | undefined;
  let waiting: number | undefined; // a number whose unit comes next
  let shift: number | undefined;
  const used = new Set<string>();
  const words = tidy(said).replaceAll('forty five', 'पैंतालीस').replaceAll('half an hour', 'half hour').split(' ');
  for (const word of words) {
    const value = isNumber(word) ? Number(word) : NUMBERS.get(word);
    if (SHIFTS.has(word)) {
      shift = SHIFTS.get(word);
    } else if (value !== undefined) {
      // "1 से 2 घंटे" is two numbers for one unit, so it isn't clear
      if (waiting !== undefined) return;
      waiting = value + (shift ?? 0);
      shift = undefined;
    } else if (HOURS.has(word) || MINUTES.has(word) || KILOS.has(word)) {
      const unit = HOURS.has(word) ? 'hours' : MINUTES.has(word) ? 'minutes' : 'kilos';
      const count = waiting ?? (shift === 0.25 ? 1.25 : undefined); // सवा घंटा
      waiting = shift = undefined;
      if (count === undefined || used.has(unit)) return;
      used.add(unit);
      if (unit === 'kilos') kilos = count;
      else minutes += count * (unit === 'hours' ? 60 : 1);
    }
  }
  if (waiting !== undefined || minutes <= 0 || kilos === 0) return;
  const each = Math.round(minutes / (kilos ?? 1));
  return each >= 1 && each <= MAX_MINUTES ? each : undefined;
}
