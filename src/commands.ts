// What she can say at each step. It finds the button she means. If that isn't clear it finds nothing,
// and then the page asks again. It never guesses.
import {story, type Buyer} from './data/story.ts';
import type {FlowEvent, Step} from './flow';

export type Command = FlowEvent | {type: 'play'} | {type: 'another'};

// Chrome writes English words in Hindi letters too. A star means: any ending.
const YES = 'हाँ, हा, जी, यस, येस, एस, ओके, ठीक, सही, करेक्ट, राइट, आगे, नेक्स्ट, yes, yeah, ok, okay, correct, right, next, haan, ha, ji, theek, thik, sahi';
const NO = 'नहीं, नही, मत, नो, नॉट, गलत, रॉन्ग, no, not, don, wrong, nahi, nahin, mat, galat';
const PLAY = 'सुन*, प्ले, लिसन, रिपीट, play, listen, repeat, sun*';
const CHANGE = 'बदल*, चेंज, change, badal*';

/** The same spelling for words that Chrome writes in more than one way */
const tidy = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replaceAll('\u093c', '') // the dot under a letter
    .replaceAll('\u0901', '\u0902') // हाँ and हां
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/[^\p{L}\p{M}\p{N}*]+/gu, ' ')
    .trim();

const BUYERS: Record<Buyer['id'], string> = {
  canteen: 'कैंटीन, कैंटिन, कैन्टीन, केंटीन, कॉलेज, पहल*, फर्स्ट, पास, नज़दीक*, बेस्ट, canteen, college, first, nearest, best, pehla, pehli',
  hostel: 'हॉस्टल, होस्टल, हास्टल, छात्र, स्टूडेंट, दूसर*, सेकंड, hostel, student, second, dusra, doosra',
  hotel: 'होटल, होटेल, छोटा, छोटे, स्मॉल, तीसर*, थर्ड, hotel, small, third, teesra, tisra',
};

export function findCommand(step: Step, said: string): Command | undefined {
  const text = ` ${tidy(said)} `;
  const has = (list: string) =>
    list.split(',').some((entry) => {
      const word = tidy(entry);
      return text.includes(word.endsWith('*') ? ` ${word.slice(0, -1)}` : ` ${word} `);
    });

  if (has(PLAY) && !has(NO)) return {type: 'play'};

  switch (step) {
    case 'readback':
      if (has(NO) || has(CHANGE) || has('फिर, दोबारा, अगेन, again, phir, dobara')) return {type: 'listen'};
      return has(YES) ? {type: 'confirm'} : undefined;

    case 'card':
      if (has(NO)) return;
      return has(YES) || has('खरीद*, खोज*, ढूँढ*, दिखा*, फाइंड, बायर*, find, buyer*, show, khari*, khoj*, dikha*')
        ? {type: 'showBuyers'}
        : undefined;

    case 'buyers': {
      const named = story.buyers.filter(({id}) => has(BUYERS[id]));
      return named.length === 1 && !has(NO) ? {type: 'choose', buyer: named[0].id} : undefined;
    }

    case 'cost':
      if (has(NO)) return;
      return has(YES) || has('कोटेशन, कोटेशन्स, क्वोटेशन, कोट, क्वोट, बना*, मेक, quote, quotation, make, bana*')
        ? {type: 'makeQuote'}
        : undefined;

    case 'quote':
      if (has(CHANGE)) return {type: 'listen'};
      if (has(NO) || has('बंद, क्लोज़, close, band')) return {type: 'back'};
      return has(YES) || has('भेज*, सेंड, send, bhej*') ? {type: 'send'} : undefined;

    case 'done':
      if (has(NO)) return;
      return has(YES) || has('बड़*, बिग*, ऑर्डर, आर्डर, दिखा*, देख*, big*, order, see, show, bada, dikha*')
        ? {type: 'biggerOrder'}
        : undefined;

    case 'group':
      if (has(NO) || has('बाद, लेटर, later, baad')) return {type: 'notNow'};
      return has(YES) || has('जुड़*, जोड़*, जॉइन, ज्वाइन, join, jud*, jod*') ? {type: 'join'} : undefined;

    case 'counter': {
      const prices: string[] = text.match(/\d{2,}/g) ?? [];
      const saysOurs = prices.includes(String(story.counter.suggest));
      const saysOther = prices.some((price) => price !== String(story.counter.suggest));
      if (saysOurs && saysOther) return;
      if (saysOther || has('कोई और, और दाम, दूसर*, अनदर, अदर, another, other, different, koi aur, aur daam')) {
        return {type: 'another'};
      }
      if (has(NO)) return {type: 'noThanks'};
      return saysOurs || has(YES) || has('दीजिए, दीजिये, दे दो, दे दीजिए, ऑफर, offer, dijiye, de do') ? {type: 'offer'} : undefined;
    }
  }
}
