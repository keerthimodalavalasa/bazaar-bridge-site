// Draft. A person who speaks this language must check it.
// Hindi is Meena's language. The buyer reads English. Her numbers come from her note, the sample ones from story.ts.
import {makeDeal, type Counter, type Deal, type Group, type Match, type Reason} from '../logic/deal.ts';
import type {Details, Question} from '../logic/note.ts';
import type {PriceCheck} from '../logic/price.ts';
import {sampleDetails, sellerName, type BuyerId} from './story.ts';

export type Line = {hi: string; en: string};

/** 10500 is written as 10,500 */
const number = (value: number) => value.toLocaleString('en-IN', {maximumFractionDigits: 2});
const rupees = (value: number) => `₹${number(value)}`;

/** The sample story, for the landing page */
const sample = makeDeal(sampleDetails, 'canteen');

const buyerNames: Record<BuyerId, Line> = {
  canteen: {hi: 'कॉलेज कैंटीन', en: 'College canteen'},
  hostel: {hi: 'छात्र हॉस्टल', en: 'Student hostel'},
  hotel: {hi: 'छोटा होटल', en: 'Small hotel'},
  women: {hi: 'कामकाजी महिला हॉस्टल', en: 'Working women hostel'},
  sweets: {hi: 'मिठाई की दुकान', en: 'Sweet shop'},
  store: {hi: 'किराना दुकान', en: 'Grocery shop'},
};

const reasons: Record<Reason, Line> = {
  takesAll: {hi: 'आप हफ़्ते में जितना बनाती हैं, सब ले सकते हैं', en: 'Can take all you make in a week'},
  paysMost: {hi: 'सबसे ज़्यादा दाम देते हैं', en: 'Pays the most'},
  paysMostFar: {hi: 'सबसे ज़्यादा दाम, पर थोड़ा दूर', en: 'Pays the most, but is farther away'},
  nearest: {hi: 'सबसे पास', en: 'The nearest'},
  paysPrice: {hi: 'आपका दाम देते हैं', en: 'Pays your price'},
};

const counts: Line[] = [
  {hi: 'एक', en: 'one'},
  {hi: 'दो', en: 'two'},
  {hi: 'तीन', en: 'three'},
];
const found = (count: number): Line => ({
  hi: `${counts[count - 1].hi} खरीदार ${count === 1 ? 'मिला' : 'मिले'}`,
  en: `${counts[count - 1].en} ${count === 1 ? 'buyer' : 'buyers'}`,
});

/** What she earns or loses on one kg, in words */
const result = (perKg: number): Line =>
  perKg < 0
    ? {hi: `हर किलो पर ${rupees(-perKg)} का नुकसान होगा।`, en: `You would lose ${rupees(-perKg)} on every kg.`}
    : perKg === 0
      ? {hi: 'आपके पास कुछ नहीं बचेगा।', en: 'You would earn nothing.'}
      : {hi: `आप हर किलो पर ${rupees(perKg)} कमाती हैं।`, en: `You earn ${rupees(perKg)} on every kg.`};

const lowest = ({lowestSafe}: PriceCheck): Line => ({
  hi: `${rupees(lowestSafe)} से कम पर मत बेचिए।`,
  en: `Don't sell below ${rupees(lowestSafe)}.`,
});
const usePrice = (price: number): Line => ({hi: `${rupees(price)} का दाम रखिए`, en: `Use ${rupees(price)}`});

const questions: Record<Question, Line> = {
  product: {hi: 'मैं समझ नहीं पाई। आप क्या बनाती हैं?', en: "I didn't catch that. What do you make?"},
  quantity: {hi: 'आप हफ़्ते में कितने किलो बनाती हैं?', en: 'How many kg do you make in a week?'},
  price: {hi: 'एक किलो का दाम कितना है?', en: 'How much for one kg?'},
};

export const words = {
  sampleData: 'Sample data',
  about: 'About',

  // The landing page is for judges and other visitors, so it is in English
  landing: {
    title: 'Speak once. Get a safe quote.',
    sentence: "Bazaar Bridge turns a voice note into a quote that covers the seller's costs.",
    tryDemo: 'Try the demo',
    demoNote: 'Demo with sample data',
    phone: 'A sample chat. Meena says what she makes, and the page tells her what she earns.',
    voiceNote: {
      hi: `मैं आम का अचार बनाती हूँ, हफ़्ते में ${sampleDetails.kgPerWeek} किलो, एक किलो ₹${sampleDetails.pricePerKg} का।`,
      en: `I make mango pickle, ${sampleDetails.kgPerWeek} kg a week, ₹${sampleDetails.pricePerKg} per kg.`,
    },
    name: 'Bazaar Bridge',
    menu: 'Menu',
    how: {title: 'How it works', speak: 'Speak once', check: 'Check the cost', quote: 'Get the quote'},
    earns: result(sample.check.profitPerKg),
    sum: `₹${sampleDetails.pricePerKg} - ₹${sample.check.costPerKg} = ₹${sample.check.profitPerKg}`,
    quote: sample,
    no: {
      title: 'It says no to a bad price',
      bad: {price: `At ₹${sample.counter.asks}`, result: `she loses ₹${-sample.counter.atAsked.profitPerKg} on every kg.`},
      good: {price: `At ₹${sample.counter.suggest}`, result: `she earns ₹${sample.counter.profitAtSuggested} on every kg.`},
    },
    real: {
      title: 'What is real',
      parts: [
        {
          title: 'Sample data today',
          text: 'The buyers, the costs and the other producers are made up, and no quote is sent to anyone.',
        },
        {
          title: 'AI that works today',
          text: 'The first voice note goes through our server to Sarvam AI. One model turns speech into words, and another picks out the product, its kind, the quantity and the price. Plain code then checks that each number was really said, and asks when one is missing.',
        },
        {
          title: 'Voice choices today',
          text: 'After the first note you can speak instead of tapping. The browser turns those words into text, usually on the servers of its maker, and plain code finds the button you mean.',
        },
        {
          title: 'AI, in our design',
          text: 'Writing the words of the quote. This is not connected yet.',
        },
        {
          title: 'Plain code that works today',
          text: 'Choosing buyers, and working out the profit, the lowest safe price, the group split and the counter-offer from her own price. It makes no quote below her safe price. A language model can get a sum wrong, and she would pay for it.',
        },
      ],
      team: 'Made by team Duthi for the GHCI 27 hackathon.',
    },
  },

  mic: {
    hint: {hi: 'दबाइए और बोलिए', en: 'Tap and speak'},
    stop: {hi: 'रोकिए', en: 'Stop'},
  },

  start: {
    show: {hi: 'बताइए, आप क्या बनाती हैं।', en: 'Tell me what you make.'},
    say: {
      hi: 'पीला बटन दबाइए और बताइए कि आप क्या बनाती हैं, कितना बनाती हैं और दाम क्या है। आपकी आवाज़ समझने के लिए सर्वम ए आई को भेजी जाएगी।',
      en: 'Tap the yellow button and tell me what you make, how much and your price. Your voice will be sent to Sarvam AI to be understood.',
    },
  },

  typing: {
    open: {hi: 'लिखकर बताइए', en: 'Type instead'},
    // The example is the sample note
    example: `जैसे: आम का अचार, हफ़्ते में ${sampleDetails.kgPerWeek} किलो, ₹${sampleDetails.pricePerKg} किलो`,
    send: {hi: 'आगे बढ़िए', en: 'Go on'},
  },

  listening: {
    cancel: {hi: 'रद्द करें', en: 'Cancel'},
    sent: {hi: 'आपकी आवाज़ समझने के लिए Sarvam AI को जाती है', en: 'Your voice goes to Sarvam AI to be understood'},
    notConnected: {hi: 'आवाज़ समझने वाली सेवा जुड़ी नहीं है। सिर्फ़ नमूना चलेगा।', en: 'The voice service is not connected. Only the sample works.'},
    onDevice: {hi: 'डेमो: आपकी आवाज़ इसी फ़ोन में रहती है', en: 'Demo: your voice stays on this phone'},
    online: {hi: 'डेमो: ब्राउज़र आपकी बात इंटरनेट से समझता है', en: 'Demo: your browser understands your words online'},
    unsure: {hi: 'मैं समझ नहीं पाई। फिर से बोलिए या बटन दबाइए।', en: "I didn't understand. Speak again or tap a button."},
    noWords: {
      hi: 'मुझे कोई शब्द नहीं मिला। इंटरनेट देखिए, फिर बोलिए या बटन दबाइए।',
      en: 'No words reached me. Check your internet, then speak again or tap a button.',
    },
    heard: (said: string): Line => ({hi: `मैंने सुना: “${said}”`, en: 'What I heard'}),
    goesOn: {hi: 'डेमो: कुछ भी बोलिए, अगला कदम आएगा', en: 'Demo: any words go to the next step'},
    working: {hi: 'आपकी बात समझ रही हूँ', en: 'Understanding your note'},
    noMicrophone: {hi: 'माइक्रोफ़ोन बंद है। लिखकर बताइए या नमूना देखिए।', en: 'The microphone is off. Type your note, or see the sample.'},
    useButtons: {hi: 'माइक्रोफ़ोन बंद है। बटन दबाइए।', en: 'The microphone is off. Tap a button.'},
    noService: {
      hi: 'आपकी बात समझने वाली सेवा अभी नहीं मिली। फिर से कोशिश कीजिए या नमूना देखिए।',
      en: 'I could not reach the service that understands your note. Try again, or see the sample.',
    },
    useSample: {hi: 'नमूना देखिए', en: 'See the sample'},
  },

  readback: {
    quantity: (kg: number): Line => ({hi: `हफ़्ते में ${number(kg)} किलो`, en: `${number(kg)} kg a week`}),
    price: (perKg: number): Line => ({hi: `${rupees(perKg)} प्रति किलो`, en: `${rupees(perKg)} per kg`}),
    yes: {hi: 'हाँ, सही है', en: 'Yes, correct'},
    again: {hi: 'फिर से बोलिए', en: 'Say it again'},
    play: {hi: 'फिर से सुनिए', en: 'Play again'},
    sample: {hi: 'यह नमूना है, आपकी बात नहीं', en: 'This is the sample, not your note'},
    say: ({product, kgPerWeek, pricePerKg}: Details): Line => ({
      hi: `${product.hi}, हफ़्ते में ${number(kgPerWeek)} किलो, एक किलो ${rupees(pricePerKg)} का। क्या यह सही है?`,
      en: `${product.en}, ${number(kgPerWeek)} kg a week, ${rupees(pricePerKg)} per kg. Is that right?`,
    }),
  },

  questions,

  card: {
    say: {hi: 'आपका प्रोडक्ट कार्ड तैयार है।', en: 'Your product card is ready.'},
    photo: {hi: 'आपकी फ़ोटो यहाँ', en: 'Your photo here'},
    find: {hi: 'खरीदार खोजिए', en: 'Find buyers'},
  },

  buyers: {
    show: (count: number): Line => {
      const {hi, en} = found(count);
      return {hi, en: `${en[0].toUpperCase()}${en.slice(1)} for you`};
    },
    say: ([best, ...others]: Match[]): Line => ({
      hi: `मुझे ${found(others.length + 1).hi}। सबसे सही ${buyerNames[best.id].hi} है, ${best.km} किलोमीटर दूर।`,
      en: `I found ${found(others.length + 1).en}. The best is the ${buyerNames[best.id].en.toLowerCase()}, ${best.km} km away.`,
    }),
    which: (matches: Match[]): Line => ({
      hi: `कौन सा खरीदार? ${matches.map(({id}) => buyerNames[id].hi).join(' या ')}?`,
      en: `Which buyer? ${matches.map(({id}) => buyerNames[id].en).join(' or ')}?`,
    }),
    /** No buyer for her product, or none who pays her price */
    none: ({isWanted, mostPaid, details, check}: Deal): Line => {
      if (!isWanted) {
        return {
          hi: `${details.product.hi} के लिए अभी कोई नमूना खरीदार नहीं है।`,
          en: `There is no sample buyer for this yet: ${details.product.en}.`,
        };
      }
      if (mostPaid === undefined) {
        return {
          hi: `कोई खरीदार ${rupees(check.lowestSafe)} नहीं देता। इससे कम पर आपको घाटा हो सकता है।`,
          en: `No buyer pays ${rupees(check.lowestSafe)}. Selling for less isn't safe for you.`,
        };
      }
      return {
        hi: `${rupees(details.pricePerKg)} पर कोई खरीदार नहीं मिला। सबसे ज़्यादा ${rupees(mostPaid)} मिल सकते हैं।`,
        en: `Nobody pays ${rupees(details.pricePerKg)}. The most a buyer pays is ${rupees(mostPaid)}.`,
      };
    },
    best: {hi: 'सबसे सही', en: 'Best match'},
    name: ({id}: {id: BuyerId}): Line => buyerNames[id],
    reason: (buyer: Match): Line => reasons[buyer.reason],
    needs: (buyer: Match): Line => ({
      hi: `${buyer.km} किमी दूर, हफ़्ते में ${buyer.kgPerWeek} किलो`,
      en: `${buyer.km} km away, ${buyer.kgPerWeek} kg a week`,
    }),
    pays: (buyer: Match): Line => ({hi: `${rupees(buyer.paysUpTo)} तक`, en: 'per kg, at most'}),
  },

  cost: {
    // "Sample costs" goes away when the page asks for her own costs
    say: ({check, details, profitPerWeek}: Deal): Line => {
      const at = rupees(details.pricePerKg);
      const perKg = rupees(Math.abs(check.profitPerKg));
      if (check.status === 'safe') {
        return {
          hi: `नमूने के खर्च पर आप हर किलो पर ${perKg} कमाती हैं, हफ़्ते में ${rupees(profitPerWeek)}।`,
          en: `With the sample costs you earn ${perKg} on every kg, ${rupees(profitPerWeek)} a week.`,
        };
      }
      return check.status === 'loss'
        ? {
            hi: `नमूने के खर्च पर, ${at} में बेचने से हर किलो पर ${perKg} का नुकसान होगा। ${lowest(check).hi}`,
            en: `With the sample costs you lose ${perKg} on every kg at ${at}. ${lowest(check).en}`,
          }
        : {
            hi: `नमूने के खर्च पर, ${at} में हर किलो पर सिर्फ़ ${perKg} बचेंगे। ${lowest(check).hi}`,
            en: `With the sample costs you keep only ${perKg} on every kg at ${at}. ${lowest(check).en}`,
          };
    },
    result,
    lowest,
    usePrice,
    payers: (price: number): Line => ({hi: `${rupees(price)} देने वाले खरीदार देखिए`, en: `See buyers who pay ${rupees(price)}`}),
    perWeek: ({kg, profitPerWeek}: Deal): Line => ({
      hi: `हफ़्ते में ${number(kg)} किलो पर ${rupees(profitPerWeek)}`,
      en: `${rupees(profitPerWeek)} a week on ${number(kg)} kg`,
    }),
    rupees,
    sampleCosts: {hi: 'यह खर्च नमूने का है, आपका नहीं', en: 'These costs are a sample, not yours'},
    title: {hi: 'एक किलो का हिसाब', en: 'For one kg'},
    make: {hi: 'बनाने का खर्च', en: 'Making'},
    deliver: {hi: 'पहुँचाने का खर्च', en: 'Delivery'},
    total: {hi: 'कुल खर्च', en: 'Total cost'},
    price: {hi: 'आपका दाम', en: 'Your price'},
    makeQuote: {hi: 'कोटेशन बनाइए', en: 'Make the quote'},
  },

  quote: {
    // The buyer reads this part, so it is only in the buyer's language.
    forBuyer: ({buyer, details, kg}: Deal) => ({
      title: buyer ? `Quote for ${buyerNames[buyer.id].en}` : 'Quote',
      rows: [
        ['From', sellerName],
        ['Product', details.product.en],
        ['Quantity', `${number(kg)} kg a week`],
      ],
      price: ['Price', `${rupees(details.pricePerKg)} per kg`],
    }),
    listen: {hi: 'सुनिए', en: 'Listen'},
    send: {hi: 'खरीदार को भेजिए', en: 'Send to buyer'},
    change: {hi: 'कुछ बदलिए', en: 'Change something'},
    close: {hi: 'बंद करें', en: 'Close'},
    noInternet: {
      hi: 'इंटरनेट नहीं है। नेटवर्क देखकर फिर से दबाइए।',
      en: 'No internet. Check your network and tap again.',
    },
    say: ({kg, details}: Deal): Line => ({
      hi: `मैं लिखूँगी: हफ़्ते में ${number(kg)} किलो, एक किलो ${rupees(details.pricePerKg)} का। क्या भेज दूँ?`,
      en: `I will offer ${number(kg)} kg a week at ${rupees(details.pricePerKg)}. Shall I send it?`,
    }),
  },

  group: {
    wants: ({buyer, kg, pricePerKg}: Group): Line => ({
      hi: `${buyerNames[buyer].hi} को इस हफ़्ते ${kg} किलो चाहिए, ${rupees(pricePerKg)} किलो`,
      en: `A ${buyerNames[buyer].en.toLowerCase()} wants ${kg} kg this week, at ${rupees(pricePerKg)} per kg`,
    }),
    why: ({kg, split, missingKg}: Group): Line => {
      const people = counts[split.length - 1];
      return missingKg === 0
        ? {hi: `आप ${people.hi} लोग मिलकर ${kg} किलो पूरा कर सकती हैं।`, en: `The ${people.en} of you can fill the ${kg} kg together.`}
        : {
            hi: `आप ${people.hi} लोग मिलकर ${number(kg - missingKg)} किलो बना सकती हैं। ${number(missingKg)} किलो अभी कम हैं।`,
            en: `The ${people.en} of you can make ${number(kg - missingKg)} kg together. ${number(missingKg)} kg are still missing.`,
          };
    },
    share: ({split}: Group): Line => ({hi: `आपका हिस्सा: ${number(split[0].kg)} किलो`, en: `Your share: ${number(split[0].kg)} kg`}),
    total: ({total}: Group): Line => ({hi: `सबका मिलाकर ${rupees(total)}`, en: `${rupees(total)} for everyone together`}),
    // The others are not real people, so they have no names
    person: (id: number): Line => (id === 1 ? {hi: 'आप', en: 'You'} : {hi: `साथी ${id}`, en: `Producer ${id}`}),
    kilos: (kg: number): Line => ({hi: `${number(kg)} किलो`, en: `${number(kg)} kg`}),
    join: {hi: 'इस ऑर्डर में जुड़िए', en: 'Join this order'},
    notNow: {hi: 'अभी नहीं', en: 'Not now'},
  },

  counter: {
    asks: ({asks}: Counter): Line => ({
      hi: `खरीदार ${rupees(asks)} प्रति किलो देना चाहते हैं`,
      en: `The buyer asks for ${rupees(asks)} per kg`,
    }),
    offered: ({suggest}: Counter): Line => ({
      hi: `आपने ${rupees(suggest)} प्रति किलो का दाम रखा`,
      en: `You offered ${rupees(suggest)} per kg`,
    }),
    suggest: ({suggest}: Counter): Line => ({
      hi: `मेरी सलाह: ${rupees(suggest)} प्रति किलो`,
      en: `I suggest ${rupees(suggest)} per kg`,
    }),
    why: ({costPerKg, lowestSafe}: PriceCheck): Line => ({
      hi: `आपका खर्च ${rupees(costPerKg)} है, इसलिए ${rupees(lowestSafe)} से कम पर मत बेचिए।`,
      en: `Your cost is ${rupees(costPerKg)}, so your lowest safe price is ${rupees(lowestSafe)}.`,
    }),
    offer: ({suggest}: Counter): Line => ({hi: `${rupees(suggest)} का दाम दीजिए`, en: `Offer ${rupees(suggest)}`}),
    another: {hi: 'कोई और दाम बताइए', en: 'Say another price'},
    onlyThis: ({suggest}: Counter): Line => ({
      hi: `यह डेमो अभी सिर्फ़ ${rupees(suggest)} की सलाह देता है`,
      en: `For now this demo only suggests ${rupees(suggest)}`,
    }),
    noThanks: {hi: 'नहीं, धन्यवाद', en: 'No, thank you'},
    say: ({asks, atAsked, suggest}: Counter): Line => {
      const perKg = rupees(Math.abs(atAsked.profitPerKg));
      if (atAsked.status === 'loss') {
        return {
          hi: `${rupees(asks)} पर आपको हर किलो पर ${perKg} का नुकसान होगा। मेरी सलाह है ${rupees(suggest)}।`,
          en: `At ${rupees(asks)} you lose ${perKg} on every kg. I suggest ${rupees(suggest)}.`,
        };
      }
      return atAsked.status === 'low'
        ? {
            hi: `${rupees(asks)} पर हर किलो पर सिर्फ़ ${perKg} बचेंगे। मेरी सलाह है ${rupees(suggest)}।`,
            en: `At ${rupees(asks)} you keep only ${perKg} on every kg. I suggest ${rupees(suggest)}.`,
          }
        : {
            hi: `${rupees(asks)} में भी आपको फ़ायदा है, पर पहले ${rupees(suggest)} माँगिए।`,
            en: `You still earn at ${rupees(asks)}, but ask for ${rupees(suggest)} first.`,
          };
    },
  },

  done: {
    show: {
      hi: 'कोटेशन तैयार है। यह एक डेमो है, इसलिए कुछ भेजा नहीं गया।',
      en: 'Quote ready. This is a demo, so nothing was sent.',
    },
    say: {hi: 'आपका कोटेशन तैयार है।', en: 'Your quote is ready.'},
    bigger: {hi: 'बड़ा ऑर्डर देखिए', en: 'See a bigger order'},
    lower: {hi: 'खरीदार कम दाम माँगे तो?', en: 'What if the buyer asks for less?'},
  },
};
