// Draft. A person who speaks this language must check it.
// Hindi is Meena's language. The buyer reads English. Her numbers come from her note, the sample ones from story.ts.
import type {MoneyQuestion} from '../logic/amount.ts';
import {
  findSale, makeDeal, sampleOffer, type Counter, type Deal, type Group, type Match, type Reason, type Sale,
} from '../logic/deal.ts';
import type {Details, Product, Question} from '../logic/note.ts';
import type {QuoteText} from '../logic/quote.ts';
import {inAll, type Costs, type PriceCheck} from '../logic/price.ts';
import {sampleCosts, sampleDetails, sellerName, type BuyerId} from './story.ts';

export type Line = {hi: string; en: string};

/** 10500 is written as 10,500 */
const inIndia = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2});
const number = (value: number) => inIndia.format(value);
const rupees = (value: number) => `₹${number(value)}`;

/** The sample story, for the landing page: her own price loses money, and only the safe one gets a quote */
const sample = makeDeal(findSale(sampleDetails, 'canteen'), sampleCosts);
const safeSample = makeDeal(findSale({...sampleDetails, pricePerKg: sample.check.lowestSafe}, 'canteen'), sampleCosts);
const lowOffer = sampleOffer(safeSample.details.pricePerKg);

const join = (...lines: Line[]): Line => ({hi: lines.map(({hi}) => hi).join(' '), en: lines.map(({en}) => en).join(' ')});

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
const noSafeBuyer = ({lowestSafe}: PriceCheck): Line => ({
  hi: `अभी कोई खरीदार ${rupees(lowestSafe)} नहीं देता।`,
  en: `No buyer pays ${rupees(lowestSafe)} now.`,
});
const usePrice = (price: number): Line => ({hi: `${rupees(price)} का दाम रखिए`, en: `Use ${rupees(price)}`});

const perWeek = (kg: number): Line => ({hi: `हफ़्ते में ${number(kg)} किलो`, en: `${number(kg)} kg a week`});
const perKilo = (price: number): Line => ({hi: `${rupees(price)} प्रति किलो`, en: `${rupees(price)} per kg`});

const questions: Record<Question, Line> = {
  product: {hi: 'मैं समझ नहीं पाई। आप क्या बनाती हैं?', en: "I didn't catch that. What do you make?"},
  quantity: {hi: 'आप हफ़्ते में कितने किलो बनाती हैं?', en: 'How many kg do you make in a week?'},
  price: {hi: 'एक किलो का दाम कितना है?', en: 'How much for one kg?'},
};

type Ask = {question: Line; hint: Line; /** How to say it, after an answer that wasn't clear */ example: Line};

/** An amount, or what a whole batch costs. Plain code divides it. */
const costExample = (perKg: number): Line => {
  const batch = sampleDetails.kgPerWeek;
  return {
    hi: `ऐसे बोलिए: ${rupees(perKg)}। या: ${batch} किलो में ${rupees(inAll(perKg, batch))}।`,
    en: `Say it like this: ${rupees(perKg)}. Or: ${rupees(inAll(perKg, batch))} for ${batch} kg.`,
  };
};

const asks: Record<MoneyQuestion, Ask> = {
  make: {
    question: {hi: 'एक किलो बनाने में आपका कितना खर्च आता है?', en: 'What does it cost you to make one kg?'},
    hint: {hi: 'सामान, गैस और डिब्बा, सब जोड़कर बताइए।', en: 'Add up the ingredients, gas and packing.'},
    example: costExample(sampleCosts.makePerKg),
  },
  deliver: {
    question: {hi: 'एक किलो खरीदार तक पहुँचाने में कितना खर्च आता है?', en: 'What does it cost to bring one kg to the buyer?'},
    hint: {hi: 'खरीदार खुद ले जाते हैं, तो कोई खर्च नहीं।', en: 'If the buyer collects it, there is no cost.'},
    example: costExample(sampleCosts.deliverPerKg),
  },
  offer: {
    question: {
      hi: 'खरीदार कम दाम माँग रहे हैं? वे एक किलो का कितना देना चाहते हैं?',
      en: 'Is the buyer asking for less? What do they offer for one kg?',
    },
    hint: {hi: 'मैं बताऊँगी कि क्या जवाब देना है।', en: 'I will tell you what to answer.'},
    example: {hi: `सिर्फ़ एक दाम बोलिए, जैसे ${rupees(lowOffer)}।`, en: `Say just one price, like ${rupees(lowOffer)}.`},
  },
};
const notClear: Line = {hi: 'मैं समझ नहीं पाई।', en: "I didn't catch that."};

export const words = {
  sampleData: 'Sample data',
  about: 'About',

  // The landing page is for judges and other visitors, so it is in English
  landing: {
    title: 'Speak once. Get a safe quote.',
    giant: {left: 'Speak', right: 'once.'},
    second: 'Get a safe quote.',
    sentence: "Bazaar Bridge turns a voice note into a quote that covers the seller's costs.",
    tryDemo: 'Try the demo',
    demoNote: 'Demo with sample data',
    skip: 'Skip to how it works',
    hear: 'Hear her note',
    stop: 'Stop',
    noVoice: 'This browser has no Hindi voice',
    jar: 'A brown and white pickle jar with a cotton cloth tied on top',
    terrace: 'Pickle jars standing in the sun on a rooftop',
    tag: {price: `₹${sampleDetails.pricePerKg}`, unit: 'per kg'},
    voiceNote: {
      hi: `मैं आम का अचार बनाती हूँ, हफ़्ते में ${sampleDetails.kgPerWeek} किलो, एक किलो ₹${sampleDetails.pricePerKg} का।`,
      en: `I make mango pickle, ${sampleDetails.kgPerWeek} kg a week, ₹${sampleDetails.pricePerKg} per kg.`,
    },
    name: 'Bazaar Bridge',
    menu: 'Menu',
    close: 'Close',
    how: {title: 'How it works', speak: 'Speak once', check: 'Check the cost', quote: 'Get the quote'},
    check: {
      status: sample.check.status,
      sum: `${rupees(sampleDetails.pricePerKg)} − ${rupees(sample.check.costPerKg)} = ${sample.check.profitPerKg < 0 ? '−' : ''}${rupees(Math.abs(sample.check.profitPerKg))}`,
      answer: join(result(sample.check.profitPerKg), lowest(sample.check)),
    },
    quote: safeSample,
    no: {
      title: 'It says no to a bad price',
      move: 'Move the price',
      cost: 'Her cost',
      price: 'Price',
      perKg: (price: number) => perKilo(price).en,
      at: (price: number) => `At ${rupees(price)}`,
      result: ({status, profitPerKg, lowestSafe}: PriceCheck) => {
        if (status === 'safe') return `she earns ${rupees(profitPerKg)} on every kg.`;
        if (status === 'loss') return `she loses ${rupees(-profitPerKg)} on every kg.`;
        const keeps = profitPerKg === 0 ? 'she earns nothing.' : `she keeps only ${rupees(profitPerKg)}.`;
        return `${keeps} Don't sell below ${rupees(lowestSafe)}.`;
      },
    },
    real: {
      title: 'What is real',
      parts: [
        {
          title: 'Sample data today',
          text: 'The buyers and the other producers are made up, and no quote is sent to anyone. Her costs are made up only in the sample note.',
        },
        {
          title: 'AI that understands her',
          text: 'The first voice note goes through our server to Sarvam AI. One model turns speech into words, and another picks out the product, its kind, the quantity and the price. Her costs and a buyer\'s offer are understood the same way. Plain code then checks that each number was really said, and asks when one is missing.',
        },
        {
          title: 'AI that writes the quote',
          text: 'The same model writes the words, in English for the buyer and in Hindi for her. It never gets her price or her kilos: it leaves blanks, and plain code fills them. A text with a number of its own, or with a claim such as "fresh" or "certified", is not used. Then the quote has our fixed words.',
        },
        {
          title: 'AI that speaks to her',
          text: 'A Sarvam AI voice reads every answer aloud in Hindi, with her numbers in it, so she does not have to read. If it can\'t be reached, the browser\'s own voice reads the answer.',
        },
        {
          title: 'Voice choices',
          text: 'You can speak instead of tapping the buttons. The browser turns those words into text, usually on the servers of its maker, and plain code finds the button you mean.',
        },
        {
          title: 'Plain code that works today',
          text: 'Choosing buyers, and working out the profit, the lowest safe price, the group split and the counter-offer from her own price and costs. It makes no quote below her safe price. A language model can get a sum wrong, and she would pay for it.',
        },
      ],
    },
    end: {left: 'Try the', right: 'demo'},
    team: 'Made by team Duthi for the GHCI 27 hackathon.',
    pictures: 'Demo with sample data. Pictures made with AI.',
  },

  mic: {
    hint: {hi: 'दबाइए और बोलिए', en: 'Tap and speak'},
    stop: {hi: 'रोकिए', en: 'Stop'},
  },

  start: {
    show: {hi: 'बताइए, आप क्या बनाती हैं।', en: 'Tell me what you make.'},
    say: {
      hi: 'पीला बटन दबाइए और बताइए कि आप क्या बनाती हैं, कितना बनाती हैं और दाम क्या है। आपकी आवाज़ और मेरे जवाब सर्वम ए आई को जाते हैं।',
      en: 'Tap the yellow button and tell me what you make, how much and your price. Your voice and my answers go to Sarvam AI.',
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
    sent: {hi: 'आपकी आवाज़ और मेरे जवाब Sarvam AI को जाते हैं', en: 'Your voice and my answers go to Sarvam AI'},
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
    typeNumber: {hi: 'मैं अभी सुन नहीं पा रही। नंबर लिखकर बताइए।', en: "I can't hear you right now. Type only the number."},
    useSample: {hi: 'नमूना देखिए', en: 'See the sample'},
  },

  readback: {
    quantity: perWeek,
    price: perKilo,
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
    none: ({most, details}: Sale, check?: PriceCheck): Line => {
      if (most === 0) {
        return {
          hi: `${details.product.hi} के लिए अभी कोई नमूना खरीदार नहीं है।`,
          en: `There is no sample buyer for this yet: ${details.product.en}.`,
        };
      }
      if (check && most < check.lowestSafe) return noSafeBuyer(check);
      return {
        hi: `${rupees(details.pricePerKg)} पर कोई खरीदार नहीं मिला। सबसे ज़्यादा ${rupees(most)} मिल सकते हैं।`,
        en: `Nobody pays ${rupees(details.pricePerKg)}. The most a buyer pays is ${rupees(most)}.`,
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

  ask: {
    ...asks,
    notClear,
    say: (asked: MoneyQuestion, isUnclear = false, {makePerKg}: Partial<Costs> = {}): Line => {
      const {question, hint, example} = asks[asked];
      if (isUnclear) return join(notClear, question, example);
      return asked === 'deliver' && makePerKg !== undefined
        ? join({hi: `बनाने में ${rupees(makePerKg)}। अब बताइए,`, en: `${rupees(makePerKg)} to make it. Now tell me:`}, question, hint)
        : join(question, hint);
    },
    made: (perKg: number): Line => ({hi: `बनाने का खर्च: ${rupees(perKg)} प्रति किलो`, en: `Making: ${rupees(perKg)} per kg`}),
    noCost: {hi: 'कोई खर्च नहीं', en: 'No cost'},
    sampleOffer: (price: number): Line => ({hi: `नमूना दाम लीजिए: ${rupees(price)}`, en: `Use a sample offer: ${rupees(price)}`}),
  },

  costs: {
    title: {hi: 'एक किलो पर आपका खर्च', en: 'Your cost for one kg'},
    change: {hi: 'खर्च बदलिए', en: 'Change the costs'},
    say: ({makePerKg, deliverPerKg, isSample}: Costs): Line => {
      const whose: Line = isSample ? {hi: 'नमूने का खर्च: ', en: 'The sample costs: '} : {hi: '', en: ''};
      const delivery: Line = deliverPerKg === 0
        ? {hi: 'पहुँचाने का कोई खर्च नहीं', en: 'nothing to deliver it'}
        : {hi: `पहुँचाने में ${rupees(deliverPerKg)}`, en: `${rupees(deliverPerKg)} to deliver it`};
      return {
        hi: `${whose.hi}एक किलो बनाने में ${rupees(makePerKg)}, और ${delivery.hi}। क्या यह सही है?`,
        en: `${whose.en}${rupees(makePerKg)} to make one kg, and ${delivery.en}. Is that right?`,
      };
    },
  },

  cost: {
    say: ({check, details, profitPerWeek, most}: Deal): Line => {
      const at = rupees(details.pricePerKg);
      const advice = most < check.lowestSafe ? join(lowest(check), noSafeBuyer(check)) : lowest(check);
      const perKg = rupees(Math.abs(check.profitPerKg));
      if (check.status === 'safe') {
        return {
          hi: `आप हर किलो पर ${perKg} कमाती हैं, हफ़्ते में ${rupees(profitPerWeek)}।`,
          en: `You earn ${perKg} on every kg, ${rupees(profitPerWeek)} a week.`,
        };
      }
      return check.status === 'loss'
        ? {
            hi: `${at} में बेचने से हर किलो पर ${perKg} का नुकसान होगा। ${advice.hi}`,
            en: `You lose ${perKg} on every kg at ${at}. ${advice.en}`,
          }
        : {
            hi: `${at} में हर किलो पर सिर्फ़ ${perKg} बचेंगे। ${advice.hi}`,
            en: `You keep only ${perKg} on every kg at ${at}. ${advice.en}`,
          };
    },
    result,
    lowest,
    noSafeBuyer,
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
      from: `From ${sellerName}`,
      product: details.product.en,
      quantity: perWeek(kg).en,
      price: perKilo(details.pricePerKg).en,
    }),
    /** The words, with her own numbers in the blanks */
    message: ({details, kg}: Deal, text: QuoteText): Line => {
      const [quantity, price] = [perWeek(kg), perKilo(details.pricePerKg)];
      const fill = (language: keyof Line) =>
        text[language].replace('{quantity}', quantity[language]).replace('{price}', price[language]);
      return {hi: fill('hi'), en: fill('en')};
    },
    /** When the AI can't write it */
    standard: ({hi, en}: Product): QuoteText => ({
      hi: `नमस्ते, मैं घर पर ${hi} बनाती हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। क्या यह आपके लिए ठीक रहेगा?`,
      en: `Hello, I make ${en.toLowerCase()} at home and can give you {quantity} at {price}. Does this suit you?`,
      isStandard: true,
    }),
    inHindi: {hi: 'खरीदार यह पढ़ेंगे', en: 'What the buyer reads, in Hindi'},
    byAi: {hi: 'शब्द AI ने लिखे हैं। किलो और दाम आपके हैं।', en: 'AI wrote the words. The kilos and the price are yours.'},
    byUs: {hi: 'यह तैयार वाक्य है, AI का लिखा नहीं।', en: 'This is fixed wording, not written by AI.'},
    writing: {hi: 'लिख रही हूँ', en: 'Writing'},
    listen: {hi: 'सुनिए', en: 'Listen'},
    send: {hi: 'खरीदार को भेजिए', en: 'Send to buyer'},
    change: {hi: 'कुछ बदलिए', en: 'Change something'},
    close: {hi: 'बंद करें', en: 'Close'},
    say: ({hi, en}: Line): Line => ({hi: `मैं यह लिखूँगी: ${hi} क्या भेज दूँ?`, en: `I will write: ${en} Shall I send it?`}),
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
      en: `The buyer offers ${rupees(asks)} per kg`,
    }),
    offered: ({asks, suggest}: Counter): Line =>
      suggest === asks
        ? {hi: `आपने ${rupees(asks)} पर हाँ कहा`, en: `You said yes to ${rupees(asks)}`}
        : {hi: `आपने ${rupees(suggest)} प्रति किलो का दाम रखा`, en: `You offered ${rupees(suggest)} per kg`},
    suggest: ({asks, suggest}: Counter): Line =>
      suggest === asks
        ? {hi: 'मेरी सलाह: हाँ कह दीजिए', en: 'I suggest: say yes'}
        : {hi: `मेरी सलाह: ${rupees(suggest)} प्रति किलो`, en: `I suggest ${rupees(suggest)} per kg`},
    why: ({costPerKg, lowestSafe}: PriceCheck): Line => ({
      hi: `आपका खर्च ${rupees(costPerKg)} है, इसलिए ${rupees(lowestSafe)} से कम पर मत बेचिए।`,
      en: `Your cost is ${rupees(costPerKg)}, so your lowest safe price is ${rupees(lowestSafe)}.`,
    }),
    offer: ({asks, suggest}: Counter): Line =>
      suggest === asks
        ? {hi: `${rupees(asks)} पर हाँ कहिए`, en: `Say yes to ${rupees(asks)}`}
        : {hi: `${rupees(suggest)} का दाम दीजिए`, en: `Offer ${rupees(suggest)}`},
    another: {hi: 'खरीदार का दाम बदलिए', en: "Change the buyer's price"},
    noThanks: {hi: 'नहीं, धन्यवाद', en: 'No, thank you'},
    say: ({asks, atAsked, suggest}: Counter): Line => {
      const perKg = rupees(Math.abs(atAsked.profitPerKg));
      if (suggest === asks) {
        return {
          hi: `${rupees(asks)} आपके दाम से कम नहीं है। आप हर किलो पर ${perKg} कमाएँगी। हाँ कह दीजिए।`,
          en: `${rupees(asks)} is not below your price. You earn ${perKg} on every kg. Say yes.`,
        };
      }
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
