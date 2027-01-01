// What she can say at each step. It finds the button she means. If that isn't clear it finds nothing,
// and then the page asks again. It never guesses.
import type {BuyerId} from './data/story.ts';
import {dealAt, saleAt, type FlowEvent, type Moment} from './flow.ts';

export type Command = FlowEvent | {type: 'play'};

// Chrome writes English words in Hindi letters too. A star means: any ending.
const YES = 'हाँ, हा, जी, यस, येस, एस, ओके, ठीक, सही, करेक्ट, राइट, आगे, नेक्स्ट, yes, yeah, ok, okay, correct, right, next, haan, ha, ji, theek, thik, sahi';
const NO = 'नहीं, नही, मत, नो, नॉट, गलत, रॉन्ग, no, not, don, wrong, nahi, nahin, mat, galat';
const PLAY = 'सुन*, प्ले, लिसन, रिपीट, play, listen, repeat, sun*';
const CHANGE = 'बदल*, चेंज, change, badal*';
const AGAIN = 'फिर, दोबारा, अगेन, again, phir, dobara';
const COSTS = 'खर्च*, लागत, कॉस्ट, cost, costs, kharch*';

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

/** Words for one buyer only */
const BUYERS: Record<BuyerId, string> = {
  canteen: 'कैंटीन, कैंटिन, कैन्टीन, केंटीन, कॉलेज, canteen, college',
  hostel: 'छात्र, स्टूडेंट, student, chhatra',
  women: 'महिला*, कामकाजी, वर्किंग, वुमन*, working, women*, mahila*',
  hotel: 'होटल, होटेल, hotel',
  sweets: 'मिठाई*, स्वीट*, sweet*, mithai*',
  store: 'किराना, किराने, ग्रोसरी, kirana, grocery',
};
/** "Hostel" can mean two buyers. It is clear only when one of them is on the screen. */
const SHARED: Partial<Record<BuyerId, string>> = {
  hostel: 'हॉस्टल, होस्टल, हास्टल, hostel',
  women: 'हॉस्टल, होस्टल, हास्टल, hostel',
};
/** The first, second and third card she sees */
const PLACES = [
  'पहल*, फर्स्ट, बेस्ट, first, best, pehla, pehli',
  'दूसर*, सेकंड, second, dusra, doosra',
  'तीसर*, थर्ड, third, teesra, tisra',
];
const NEAREST = 'पास, नज़दीक*, nearest, paas';

/** main is what the main button of this step does */
export function findCommand(moment: Moment, said: string, main?: FlowEvent): Command | undefined {
  const deal = dealAt(moment);
  const text = ` ${tidy(said)} `;
  const has = (list: string) =>
    list.split(',').some((entry) => {
      const word = tidy(entry);
      return word !== '' && text.includes(word.endsWith('*') ? ` ${word.slice(0, -1)}` : ` ${word} `);
    });

  // Her answers about money go to the server. Only "no" to the question about a low offer is a button.
  if (moment.asked) return moment.asked === 'offer' && has(NO) ? {type: 'notNow'} : undefined;
  if (has(PLAY) && !has(NO)) return {type: 'play'};

  switch (moment.step) {
    case 'readback':
      if (has(NO) || has(CHANGE) || has(AGAIN)) return {type: 'listen'};
      return has(YES) ? {type: 'confirm'} : undefined;

    case 'costs':
      if (has(NO) || has(CHANGE) || has(AGAIN)) return {type: 'changeCosts'};
      return has(YES) ? {type: 'confirm'} : undefined;

    case 'card':
      if (has(NO)) return;
      return has(YES) || has('खरीद*, खोज*, ढूँढ*, दिखा*, फाइंड, बायर*, find, buyer*, show, khari*, khoj*, dikha*')
        ? {type: 'showBuyers'}
        : undefined;

    case 'buyers': {
      if (has(NO)) return;
      const shown = saleAt(moment)?.matches ?? [];
      if (shown.length === 0) return main && (has(YES) || has('दाम, रख*, price, use, rakh*')) ? main : undefined;
      const nearest = Math.min(...shown.map(({km}) => km));
      const ways = [
        shown.filter(({id}) => has(BUYERS[id])),
        shown.filter(({id}) => has(SHARED[id] ?? '')),
        shown.filter((_, i) => has(PLACES[i])),
        shown.filter(({km}) => km === nearest && has(NEAREST)),
      ];
      const named = ways.find((found) => found.length > 0) ?? [];
      return named.length === 1 ? {type: 'choose', buyer: named[0].id} : undefined;
    }

    case 'cost':
      if (has(COSTS)) return has(CHANGE) || has(NO) ? {type: 'changeCosts'} : undefined;
      if (has(NO)) return;
      if (deal?.check.status !== 'safe') {
        // There is no quote for this price, so she hears the reason again
        if (has('कोटेशन, क्वोटेशन, कोट, क्वोट, quote, quotation')) return {type: 'play'};
        return main?.type === 'usePrice' && (has(YES) || has('दाम, रख*, खरीद*, price, use, buyer*, rakh*')) ? main : undefined;
      }
      return has(YES) || has('कोटेशन, कोटेशन्स, क्वोटेशन, कोट, क्वोट, बना*, मेक, quote, quotation, make, bana*')
        ? {type: 'makeQuote'}
        : undefined;

    case 'quote':
      if (has(CHANGE)) return {type: 'listen'};
      if (has(NO) || has('बंद, क्लोज़, close, band')) return {type: 'back'};
      return has(YES) || has('भेज*, सेंड, send, bhej*') ? {type: 'send'} : undefined;

    case 'done':
      if (has(NO)) return;
      return has(YES) || has('बड़*, बिग*, ऑर्डर, आर्डर, कम, दिखा*, देख*, big*, order, less, lower, see, show, bada, kam, dikha*')
        ? main
        : undefined;

    case 'group':
      if (has(NO) || has('बाद, लेटर, later, baad')) return {type: 'notNow'};
      return has(YES) || has('जुड़*, जोड़*, जॉइन, ज्वाइन, join, jud*, jod*') ? {type: 'join'} : undefined;

    case 'counter': {
      const prices: string[] = text.match(/\d{2,}/g) ?? [];
      const ours = String(deal?.counter?.suggest);
      const saysOurs = prices.includes(ours);
      const saysOther = prices.some((price) => price !== ours);
      if (saysOurs && saysOther) return;
      if (saysOther || has(CHANGE) || has('कोई और, और दाम, दूसर*, अनदर, अदर, another, other, different, koi aur, aur daam')) {
        return {type: 'another'};
      }
      if (has(NO)) return {type: 'noThanks'};
      return saysOurs || has(YES) || has('दीजिए, दीजिये, दे दो, दे दीजिए, ऑफर, offer, dijiye, de do') ? {type: 'offer'} : undefined;
    }
  }
}
