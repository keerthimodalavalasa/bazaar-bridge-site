// Draft. A person who speaks this language must check it.
// Hindi is her language. The buyer reads English. Her numbers come from her note, the sample ones from makers.ts.
// Money is always in plain rupees: what she gets, what she spends, and what she earns or loses.
import type {AmountQuestion} from '../logic/amount.ts';
import {findSale, makeDeal, type Counter, type Deal, type Group, type Match} from '../logic/deal.ts';
import {unitOf, type Details, type Product, type Question} from '../logic/note.ts';
import type {QuoteText} from '../logic/quote.ts';
import {START_RATE, times, withoutTime, type Costs, type PriceCheck} from '../logic/price.ts';
import type {Maker} from './makers.ts';
import type {BuyerId} from './story.ts';

export type Line = {hi: string; en: string};

/** 10500 is written as 10,500 */
const inIndia = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2});
const number = (value: number) => inIndia.format(value);
const rupees = (value: number) => `₹${number(value)}`;

const join = (...lines: Line[]): Line => ({hi: lines.map(({hi}) => hi).join(' '), en: lines.map(({en}) => en).join(' ')});
const small = (text: string) => text.replace(/^./, (letter) => letter.toLowerCase());

const buyerNames: Record<BuyerId, Line> = {
  canteen: {hi: 'कॉलेज कैंटीन', en: 'College canteen'},
  hostel: {hi: 'छात्र हॉस्टल', en: 'Student hostel'},
  hotel: {hi: 'छोटा होटल', en: 'Small hotel'},
  women: {hi: 'कामकाजी महिला हॉस्टल', en: 'Working women hostel'},
  sweets: {hi: 'मिठाई की दुकान', en: 'Sweet shop'},
  store: {hi: 'किराना दुकान', en: 'Grocery shop'},
  tea: {hi: 'स्टेशन की चाय दुकान', en: 'Station tea stall'},
  cafe: {hi: 'घाट का कैफ़े', en: 'Riverside café'},
  lassi: {hi: 'लस्सी की दुकान', en: 'Lassi shop'},
  caterer: {hi: 'शादी का कैटरर', en: 'Wedding caterer'},
  kitchen: {hi: 'मंदिर की रसोई', en: 'Temple kitchen'},
  chaat: {hi: 'चाट का ठेला', en: 'Chaat cart'},
  boutique: {hi: 'शहर का बुटीक', en: 'City boutique'},
  craft: {hi: 'हस्तशिल्प की दुकान', en: 'Handicraft shop'},
  cloth: {hi: 'कपड़े की दुकान', en: 'Cloth shop'},
  temple: {hi: 'मंदिर की दुकान', en: 'Temple shop'},
  decorator: {hi: 'शादी की सजावट वाले', en: 'Wedding decorator'},
  florist: {hi: 'फूल की दुकान', en: 'Flower stall'},
  dhaba: {hi: 'हाईवे का ढाबा', en: 'Highway dhaba'},
  grocer: {hi: 'सब्ज़ी की दुकान', en: 'Vegetable shop'},
  puja: {hi: 'पूजा सामान की दुकान', en: 'Puja shop'},
  trader: {hi: 'थोक व्यापारी', en: 'Wholesale trader'},
};
/** Before "को" a name changes its ending: छोटा होटल, but छोटे होटल को */
const toBuyer = (id: BuyerId) =>
  `${buyerNames[id].hi.replace('छोटा ', 'छोटे ').replace(' का ', ' के ').replace(/ा$/, 'े')} को`;

const counts: Line[] = [
  {hi: 'एक', en: 'one'},
  {hi: 'दो', en: 'two'},
  {hi: 'तीन', en: 'three'},
];
const found = (count: number): Line => ({
  hi: `${counts[count - 1].hi} खरीदार ${count === 1 ? 'मिला' : 'मिले'}`,
  en: `${counts[count - 1].en} ${count === 1 ? 'buyer' : 'buyers'}`,
});

/** 600 cups, one dupatta or 15 kg */
const amount = (product: Product, count: number): Line => {
  const {one, many} = unitOf(product);
  const name = count === 1 ? one : many;
  return {hi: `${number(count)} ${name.hi}`, en: `${number(count)} ${name.en}`};
};
/** What her price is for: 100 cups, one dupatta or one kg */
const lotOf = (product: Product): Line => {
  const {lot, one} = unitOf(product);
  return lot === 1 ? {hi: `एक ${one.hi}`, en: `one ${one.en}`} : amount(product, lot);
};
const perWeek = (product: Product, count: number): Line => {
  const {hi, en} = amount(product, count);
  return {hi: `हफ़्ते में ${hi}`, en: `${en} a week`};
};
/** For each hundred, each kilo or each piece, in Hindi */
const per = (product: Product) => {
  const {lot, one} = unitOf(product);
  return `प्रति ${lot === 1 ? one.hi : 'सैकड़ा'}`;
};
const perLot = (product: Product, price: number): Line => {
  const {lot, one} = unitOf(product);
  return {
    hi: `${rupees(price)} ${per(product)}`,
    en: lot !== 1 ? `${rupees(price)} per ${lot}` : one.en === 'kg' ? `${rupees(price)} per kg` : `${rupees(price)} each`,
  };
};

/** 105 minutes is 1 hour and 45 minutes */
const clock = (minutes: number): Line => {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  const parts = (hour: string, minute: string) =>
    [hours > 0 && `${number(hours)} ${hour}`, (rest > 0 || hours === 0) && `${rest} ${minute}`].filter(Boolean).join(' ');
  return {hi: parts(hours === 1 ? 'घंटा' : 'घंटे', 'मिनट'), en: parts('h', 'min')};
};

/** What she earns or loses on one lot */
const result = (product: Product, {status, profit}: PriceCheck): Line => {
  const {hi, en} = unitOf(product).onEach;
  const money = rupees(Math.abs(profit));
  if (profit < 0) return {hi: `${hi} ${money} का नुकसान होगा।`, en: `You lose ${money} ${en}.`};
  if (profit === 0) return {hi: 'आपके पास कुछ नहीं बचेगा।', en: 'You earn nothing.'};
  return status === 'low'
    ? {hi: `${hi} सिर्फ़ ${money} बचेंगे।`, en: `You keep only ${money} ${en}.`}
    : {hi: `आप ${hi} ${money} कमाएँगी।`, en: `You earn ${money} ${en}.`};
};

const askFor = (price: number): Line => ({hi: `${rupees(price)} माँगिए।`, en: `Ask for ${rupees(price)}.`});

/** Her price is safe, but nobody pays it. Or nobody pays any safe price. */
const noBuyer = ({details: {product, price}, most, check}: Deal): Line => {
  if (most === 0) {
    return {hi: `${product.hi} के लिए अभी कोई नमूना खरीदार नहीं है।`, en: `There is no sample buyer for this yet: ${product.en}.`};
  }
  if (most < check.cost) {
    return {
      hi: `कोई खरीदार आपका खर्च ${rupees(check.cost)} भी नहीं देता। नुकसान में मत बेचिए।`,
      en: `No buyer pays even your cost, ${rupees(check.cost)}. Don't sell at a loss.`,
    };
  }
  return {
    hi: `अभी कोई खरीदार ${rupees(price)} नहीं देता। सबसे ज़्यादा ${rupees(most)} मिल सकते हैं।`,
    en: `No buyer pays ${rupees(price)} now. The most is ${rupees(most)}.`,
  };
};

const questions: Record<Question, Line> = {
  product: {hi: 'मैं समझ नहीं पाई। आप क्या बनाती हैं?', en: "I didn't catch that. What do you make?"},
  quantity: {hi: 'आप हफ़्ते में कितने किलो बनाती हैं?', en: 'How many kg do you make in a week?'},
  price: {hi: 'एक किलो का दाम कितना है?', en: 'How much for one kg?'},
};
const notClear: Line = {hi: 'मैं समझ नहीं पाई।', en: "I didn't catch that."};

type Ask = {question: (lot: Line, onEach: Line) => Line; hint: Line; /** How to say it, after an answer that wasn't clear */ example: Line};

/** An amount, or what a whole batch costs. Plain code divides it. */
const costExample = (price: number, batch = 20): Line => ({
  hi: `ऐसे बोलिए: ${rupees(price)}। या: ${batch} किलो में ${rupees(times(price, batch))}।`,
  en: `Say it like this: ${rupees(price)}. Or: ${rupees(times(price, batch))} for ${batch} kg.`,
});

const asks: Record<AmountQuestion, Ask> = {
  make: {
    question: ({hi, en}) => ({hi: `${hi} बनाने में आपका कितना खर्च आता है?`, en: `What does it cost you to make ${en}?`}),
    hint: {hi: 'सामान, गैस और डिब्बा, सब जोड़कर बताइए।', en: 'Add up the materials, gas and packing.'},
    example: costExample(140),
  },
  time: {
    question: ({hi, en}) => ({hi: `${hi} बनाने में आपका कितना समय लगता है?`, en: `How long does it take you to make ${en}?`}),
    hint: {hi: 'आपका समय भी खर्च है।', en: 'Your time is a cost too.'},
    example: {hi: 'ऐसे बोलिए: 45 मिनट। या: 20 किलो में 5 घंटे।', en: 'Say it like this: 45 minutes. Or: 5 hours for 20 kg.'},
  },
  deliver: {
    question: ({hi, en}) => ({hi: `${hi} खरीदार तक पहुँचाने में कितना खर्च आता है?`, en: `What does it cost to bring ${en} to the buyer?`}),
    hint: {hi: 'खरीदार खुद ले जाते हैं, तो कोई खर्च नहीं।', en: 'If the buyer collects it, there is no cost.'},
    example: costExample(15),
  },
  offer: {
    question: ({en}, onEach) => ({hi: `खरीदार ${onEach.hi} कितना दे रहे हैं?`, en: `What does the buyer offer for ${en}?`}),
    hint: {hi: 'मैं बताऊँगी कि क्या जवाब देना है।', en: 'I will tell you what to answer.'},
    example: {hi: `सिर्फ़ एक दाम बोलिए, जैसे ${rupees(150)}।`, en: `Say just one price, like ${rupees(150)}.`},
  },
};

const costNames = {
  make: {hi: 'सामान', en: 'Materials'},
  time: {hi: 'आपका समय', en: 'Your time'},
  deliver: {hi: 'पहुँचाना', en: 'Carrying'},
};

export const words = {
  sampleData: 'Sample data',
  allMakers: 'All makers',
  rupees,
  lotOf,
  clock,

  // The landing page is for judges and other visitors, so it is in English
  landing: {
    name: 'Bazaar Bridge',
    skip: 'Skip to how it works',
    sells: ({name, note}: Maker, price: number) => `${name.en} sells ${lotOf(note.details.product!).en} for ${rupees(price)}.`,
    earns: ({status, profit}: PriceCheck) =>
      profit < 0 ? `She loses ${rupees(-profit)}.`
      : profit === 0 ? 'She earns nothing.'
      : status === 'low' ? `She keeps only ${rupees(profit)}.`
      : `She earns ${rupees(profit)}.`,
    what: 'Bazaar Bridge listens to a maker, adds up her costs and tells her what price to ask for.',
    /** What the price means for her week, and what to do */
    week: ({details, profitPerWeek, check}: Deal) => {
      const made = amount(details.product, details.perWeek).en;
      if (check.status === 'loss') return `With ${made} a week, she loses ${rupees(-profitPerWeek)} every week.`;
      if (check.status === 'low') return `That is too little to be safe. One bad week and she loses money.`;
      return `With ${made} a week, she earns ${rupees(profitPerWeek)} every week, on top of pay for her hours.`;
    },
    gets: 'She gets',
    spends: 'She spends',
    loses: 'She loses',
    keeps: 'She earns',
    herTime: ({minutes}: Costs) => `Her time, ${clock(minutes).en}`,
    carrying: 'Carrying',
    /** Why it is a loss although she has money in her hand */
    handPay: (price: number, costs: Costs) => {
      const pay = withoutTime(price, costs);
      if (!pay) return;
      return pay.left > 0
        ? `Without counting her time, ${rupees(pay.left)} is left: ${rupees(pay.perHour)} an hour for her work.`
        : 'Even without counting her time, nothing is left.';
    },
    price: (product: Product) => `Her price for ${lotOf(product).en}`,
    safe: (price: number) => `Safe from ${rupees(price)}`,
    ask: (price: number) => `Ask for ${rupees(price)}`,
    tryAs: ({name}: Maker) => `Try it as ${name.en}`,
    ownVoice: 'Use your own voice',
    choose: 'Choose a maker',
    madeUp: ({name, place}: Maker) => `${name.en} in ${place.en} is made up, and so are her costs.`,
    how: {
      title: 'How it works',
      steps: [
        ['She speaks.', 'She says what she makes, how much and her price, in Hindi.'],
        ['It adds up her costs.', 'Materials, carrying, and her own time, which most makers forget.'],
        ['It tells her what she earns or loses.', 'In rupees. If the price is too low, it says what to ask for.'],
        ['It finds buyers and writes the quote.', 'Only buyers who pay enough. She hears every word before it goes out.'],
      ],
    },
    voices: {
      title: 'Six makers to try',
      text: 'Hear what each one says. Then open the app as her.',
      hear: ({name}: Maker) => `Hear ${name.en}`,
      tryAs: ({name}: Maker) => `Try as ${name.en}`,
      result: ({note: {details}, costs}: Maker) => {
        const {check} = makeDeal(findSale(details as Details), costs);
        const where = unitOf(details.product!).onEach.en;
        if (check.status === 'loss') return `She loses ${rupees(-check.profit)} ${where}.`;
        return `She ${check.status === 'low' ? 'keeps only' : 'earns'} ${rupees(check.profit)} ${where}.`;
      },
    },
    real: {
      title: 'What is real',
      parts: [
        ['AI today', 'Sarvam AI turns her first note into words and picks out the product, the quantity and the price. It writes the words of the quote, and its voice reads every line to her.'],
        ['Plain code', 'Every sum, the safe price, the choice of buyers and the answer to a low offer. AI never sees her price and never decides one. A number she did not say is dropped.'],
        ['Made up', 'The six makers, their costs and all the buyers. With your own voice, the note and the costs are yours.'],
        ['Not built', 'Real buyers, payments, delivery and WhatsApp. No quote is sent to anyone.'],
      ],
    },
    team: 'Made by team Duthi for the GHCI 27 hackathon. Pictures made with code.',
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
    hearSample: ({name}: Maker): Line => ({hi: `${name.hi} का नमूना सुनिए`, en: `Hear ${name.en}'s sample note`}),
  },

  sample: {
    whose: ({name, place}: Maker): Line => ({hi: `नमूना: ${name.hi}, ${place.hi}`, en: `Sample: ${name.en}, ${place.en}`}),
    goOn: {hi: 'आगे बढ़िए', en: 'Go on'},
  },

  typing: {
    open: {hi: 'लिखकर बताइए', en: 'Type instead'},
    example: 'जैसे: ढींगरी मशरूम, हफ़्ते में 15 किलो, ₹160 किलो',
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
    noMicrophone: {hi: 'माइक्रोफ़ोन बंद है। लिखकर बताइए या नमूना सुनिए।', en: 'The microphone is off. Type your note, or hear the sample.'},
    useButtons: {hi: 'माइक्रोफ़ोन बंद है। बटन दबाइए।', en: 'The microphone is off. Tap a button.'},
    noService: {
      hi: 'आपकी बात समझने वाली सेवा अभी नहीं मिली। फिर से कोशिश कीजिए या नमूना सुनिए।',
      en: 'I could not reach the service that understands your note. Try again, or hear the sample.',
    },
    typeNumber: {hi: 'मैं अभी सुन नहीं पा रही। नंबर लिखकर बताइए।', en: "I can't hear you right now. Type only the number."},
  },

  readback: {
    title: {hi: 'मैंने यह सुना। क्या यह सही है?', en: 'This is what I heard. Is it right?'},
    inAWeek: {hi: 'हफ़्ते में', en: 'In a week'},
    price: (product: Product): Line => ({hi: `${per(product)} दाम`, en: `Price for ${lotOf(product).en}`}),
    amount,
    yes: {hi: 'हाँ, सही है', en: 'Yes, correct'},
    again: {hi: 'फिर से बोलिए', en: 'Say it again'},
    play: {hi: 'सुनिए', en: 'Listen'},
    sample: {hi: 'यह नमूना है, आपकी बात नहीं', en: 'This is the sample, not your note'},
    say: ({product, perWeek: count, price}: Details): Line => ({
      hi: `${product.hi}, हफ़्ते में ${amount(product, count).hi}, ${lotOf(product).hi} ${rupees(price)} में। क्या यह सही है?`,
      en: `${product.en}, ${amount(product, count).en} a week, ${rupees(price)} for ${lotOf(product).en}. Is that right?`,
    }),
  },

  questions,

  ask: {
    asks,
    question: (asked: AmountQuestion, product: Product): Line => asks[asked].question(lotOf(product), unitOf(product).onEach),
    notClear,
    say: (asked: AmountQuestion, product: Product, isUnclear = false, {make, minutes}: Partial<Costs> = {}): Line => {
      const question = words.ask.question(asked, product);
      if (isUnclear) return join(notClear, question, asks[asked].example);
      const told =
        asked === 'time' && make !== undefined ? words.ask.made(make)
        : asked === 'deliver' && minutes !== undefined ? words.ask.took(minutes)
        : undefined;
      return told ? join({hi: `${told.hi}।`, en: `${told.en}.`}, question, asks[asked].hint) : join(question, asks[asked].hint);
    },
    made: (cost: number): Line => ({hi: `सामान का खर्च ${rupees(cost)}`, en: `Materials: ${rupees(cost)}`}),
    took: (minutes: number): Line => ({hi: `आपका समय ${clock(minutes).hi}`, en: `Your time: ${clock(minutes).en}`}),
    noCost: {hi: 'कोई खर्च नहीं', en: 'No cost'},
    sampleOffer: (price: number): Line => ({hi: `नमूना दाम लीजिए: ${rupees(price)}`, en: `Use a sample offer: ${rupees(price)}`}),
  },

  costs: {
    title: (product: Product): Line => ({hi: `${unitOf(product).onEach.hi} आपका कितना खर्च है?`, en: `What do you spend on ${lotOf(product).en}?`}),
    names: costNames,
    total: {hi: 'कुल खर्च', en: 'You spend'},
    rate: {hi: 'एक घंटे का', en: 'For one hour'},
    timeIs: (time: number): Line => ({hi: costNames.time.hi, en: `Your time, ${rupees(time)}`}),
    sample: {hi: 'यह खर्च नमूने का है, आपका नहीं', en: 'These costs are a sample, not yours'},
    suggested: {hi: `एक घंटे का ${rupees(START_RATE)} मेरी सलाह है। आप बदल सकती हैं।`, en: `${rupees(START_RATE)} an hour is only my suggestion. You can change it.`},
    next: {hi: 'मैं कितना कमाऊँगी?', en: 'What do I earn?'},
    change: {hi: 'खर्च बदलिए', en: 'Change the costs'},
    again: {hi: 'फिर से बताइए', en: 'Tell me again'},
    say: (product: Product, {make, minutes, rate, deliver}: Costs, {time, cost}: PriceCheck): Line => ({
      hi: `${unitOf(product).onEach.hi} सामान ${rupees(make)}। आपका समय ${clock(minutes).hi}, एक घंटे के ${rupees(rate)} से ${rupees(time)}। ${
        deliver === 0 ? 'पहुँचाने का कोई खर्च नहीं' : `पहुँचाना ${rupees(deliver)}`}। कुल ${rupees(cost)}। क्या यह सही है?`,
      en: `For ${lotOf(product).en}: materials ${rupees(make)}. Your time ${clock(minutes).en}, at ${rupees(rate)} an hour, is ${rupees(time)}. ${
        deliver === 0 ? 'Carrying costs nothing' : `Carrying ${rupees(deliver)}`}. In all ${rupees(cost)}. Is that right?`,
    }),
  },

  cost: {
    /** The first thing she sees and hears: what she earns or loses */
    result: ({details, check, matches}: Deal): Line =>
      check.status === 'safe' && matches.length === 0
        ? {hi: `अभी कोई खरीदार ${rupees(details.price)} नहीं देता।`, en: `No buyer pays ${rupees(details.price)} now.`}
        : result(details.product, check),
    /** Under it: what to do, or what it means for her week */
    advice: (deal: Deal): Line => {
      const {check, matches, most, profitPerWeek} = deal;
      if (check.status !== 'safe') return askFor(check.lowestSafe);
      if (matches.length === 0) {
        return most >= check.cost
          ? {hi: `सबसे ज़्यादा ${rupees(most)} मिल सकते हैं।`, en: `The most a buyer pays is ${rupees(most)}.`}
          : noBuyer(deal);
      }
      return {hi: `हफ़्ते में ${rupees(profitPerWeek)}। आपके समय का पैसा अलग।`, en: `That is ${rupees(profitPerWeek)} a week, on top of your time.`};
    },
    say: (deal: Deal): Line => {
      const {details, check, matches, profitPerWeek} = deal;
      const at = {hi: `${rupees(details.price)} में बेचने पर`, en: `At ${rupees(details.price)}:`};
      const says = result(details.product, check);
      if (check.status !== 'safe') return join(at, says, askFor(check.lowestSafe));
      if (matches.length === 0) return noBuyer(deal);
      return join(at, says, {hi: `हफ़्ते में ${rupees(profitPerWeek)}।`, en: `That is ${rupees(profitPerWeek)} a week.`});
    },
    gets: {hi: 'आपको मिलेंगे', en: 'You get'},
    spends: {hi: 'आपका खर्च', en: 'You spend'},
    loses: {hi: 'नुकसान', en: 'You lose'},
    keeps: {hi: 'आपकी कमाई', en: 'You earn'},
    /** Why it is a loss although she has money in her hand */
    handPay: (price: number, costs: Costs): Line | undefined => {
      const pay = withoutTime(price, costs);
      if (!pay) return;
      return pay.left > 0
        ? {
            hi: `समय का पैसा न जोड़ें, तो ${rupees(pay.left)} बचते हैं, यानी एक घंटे के काम के ${rupees(pay.perHour)}।`,
            en: `Without counting your time, ${rupees(pay.left)} is left: ${rupees(pay.perHour)} an hour for your work.`,
          }
        : {hi: 'समय का पैसा न जोड़ें, तब भी कुछ नहीं बचता।', en: 'Even without counting your time, nothing is left.'};
    },
    tryPrice: (product: Product): Line => ({hi: `आपका दाम, ${per(product)}`, en: `Your price for ${lotOf(product).en}`}),
    safe: (price: number): Line => ({hi: `${rupees(price)} से सुरक्षित`, en: `Safe from ${rupees(price)}`}),
    usePrice: (price: number): Line => ({hi: `${rupees(price)} माँगूँगी`, en: `I will ask for ${rupees(price)}`}),
    findBuyers: {hi: 'खरीदार दिखाइए', en: 'Find buyers'},
  },

  buyers: {
    show: (count: number): Line => {
      const {hi, en} = found(count);
      return {hi: `${hi}। किसे बेचेंगी?`, en: `${en[0].toUpperCase()}${en.slice(1)} found. Who will you sell to?`};
    },
    say: ([best, ...others]: Match[]): Line => ({
      hi: `मुझे ${found(others.length + 1).hi}। सबसे सही ${buyerNames[best.id].hi} है, ${best.km} किलोमीटर दूर।`,
      en: `I found ${found(others.length + 1).en}. The best is the ${small(buyerNames[best.id].en)}, ${best.km} km away.`,
    }),
    which: (matches: Match[]): Line => ({
      hi: `कौन सा खरीदार? ${matches.map(({id}) => buyerNames[id].hi).join(' या ')}?`,
      en: `Which buyer? ${matches.map(({id}) => buyerNames[id].en).join(' or ')}?`,
    }),
    name: ({id}: {id: BuyerId}): Line => buyerNames[id],
    needs: (product: Product, buyer: Match): Line => ({
      hi: `${buyer.km} किमी, हफ़्ते में ${amount(product, buyer.perWeek).hi}`,
      en: `${buyer.km} km, takes ${amount(product, buyer.perWeek).en} a week`,
    }),
    earns: (profitPerWeek: number): Line => ({hi: rupees(profitPerWeek), en: 'you earn a week'}),
    changePrice: {hi: 'दाम बदलिए', en: 'Change the price'},
  },

  quote: {
    // The buyer reads this part, so it is only in the buyer's language.
    forBuyer: ({buyer, details: {product, price}, amount: count}: Deal, maker?: Maker) => ({
      title: buyer ? `Quote for the ${small(buyerNames[buyer.id].en)}` : 'Quote',
      from: maker && `From ${maker.name.en}, ${maker.place.en}`,
      product: product.en,
      quantity: perWeek(product, count).en,
      price: perLot(product, price).en,
    }),
    /** The words, with her own numbers in the blanks */
    message: ({details: {product, price}, amount: count}: Deal, text: QuoteText): Line => {
      const [quantity, cost] = [perWeek(product, count), perLot(product, price)];
      const fill = (language: keyof Line) =>
        text[language].replace('{quantity}', quantity[language]).replace('{price}', cost[language]);
      return {hi: fill('hi'), en: fill('en')};
    },
    /** When the AI can't write it */
    standard: ({hi, en, kind}: Product): QuoteText => {
      const isGrown = kind === 'mushrooms';
      return {
        hi: `नमस्ते, मैं घर पर ${hi} ${isGrown ? 'उगाती' : 'बनाती'} हूँ और आपको {quantity}, {price} के दाम पर दे सकती हूँ। क्या यह आपके लिए ठीक रहेगा?`,
        en: `Hello, I ${isGrown ? 'grow' : 'make'} ${en.toLowerCase()} at home and can give you {quantity} at {price}. Does this suit you?`,
        isStandard: true,
      };
    },
    inHindi: {hi: 'खरीदार यह पढ़ेंगे', en: 'What the buyer reads, in Hindi'},
    byAi: {hi: 'शब्द AI ने लिखे हैं। मात्रा और दाम आपके हैं।', en: 'AI wrote the words. The amount and the price are yours.'},
    byUs: {hi: 'यह तैयार वाक्य है, AI का लिखा नहीं।', en: 'This is fixed wording, not written by AI.'},
    writing: {hi: 'मैं कोटेशन लिख रही हूँ', en: 'Writing your quote'},
    send: {hi: 'खरीदार को भेजिए', en: 'Send to buyer'},
    close: {hi: 'वापस', en: 'Back'},
    say: ({hi, en}: Line): Line => ({hi: `मैं यह लिखूँगी: ${hi} क्या भेज दूँ?`, en: `I will write: ${en} Shall I send it?`}),
  },

  group: {
    wants: (product: Product, {buyer, amount: wanted, price}: Group): Line => ({
      hi: `${toBuyer(buyer)} इस हफ़्ते ${amount(product, wanted).hi} चाहिए, ${perLot(product, price).hi}।`,
      en: `The ${small(buyerNames[buyer].en)} wants ${amount(product, wanted).en} this week, at ${perLot(product, price).en}.`,
    }),
    why: (product: Product, {split, missing}: Group): Line => {
      const people = counts[split.length - 1];
      return missing === 0
        ? {hi: `आप ${people.hi} लोग मिलकर यह ऑर्डर पूरा कर सकती हैं।`, en: `The ${people.en} of you can fill this order together.`}
        : {
            hi: `आप ${people.hi} लोग मिलकर भी ${amount(product, missing).hi} कम बनाएँगी।`,
            en: `Even the ${people.en} of you together are ${amount(product, missing).en} short.`,
          };
    },
    share: (product: Product, {split, earns}: Group): Line => ({
      hi: `आप ${amount(product, split[0].amount).hi} बनाइए और ${rupees(earns)} कमाइए`,
      en: `You make ${amount(product, split[0].amount).en} and earn ${rupees(earns)}`,
    }),
    total: ({total}: Group): Line => ({hi: `सबका मिलाकर ${rupees(total)}`, en: `${rupees(total)} for everyone together`}),
    // The others are not real people, so they have no names
    person: (id: number): Line => (id === 1 ? {hi: 'आप', en: 'You'} : {hi: `साथी ${id}`, en: `Maker ${id}`}),
    part: number,
    join: {hi: 'इस ऑर्डर में जुड़िए', en: 'Join this order'},
    notNow: {hi: 'अभी नहीं', en: 'Not now'},
  },

  counter: {
    asks: (product: Product, {asks: offer}: Counter): Line => ({
      hi: `खरीदार ${unitOf(product).onEach.hi} ${rupees(offer)} दे रहे हैं।`,
      en: `The buyer offers ${rupees(offer)} for ${lotOf(product).en}.`,
    }),
    /** What to answer, and why */
    answer: ({asks: offer, suggest}: Counter): Line =>
      suggest === offer
        ? {hi: 'हाँ कह दीजिए।', en: 'Say yes.'}
        : {hi: `आप ${rupees(suggest)} कहिए।`, en: `Say ${rupees(suggest)}.`},
    means: (product: Product, {atAsked}: Counter): Line => result(product, atAsked),
    offer: ({asks: offer, suggest}: Counter): Line =>
      suggest === offer
        ? {hi: `${rupees(offer)} पर हाँ`, en: `Yes to ${rupees(offer)}`}
        : {hi: `${rupees(suggest)} कहूँगी`, en: `I say ${rupees(suggest)}`},
    price: {hi: 'खरीदार का दाम', en: "The buyer's price"},
    another: {hi: 'दूसरा दाम बोलिए', en: 'Say another price'},
    noThanks: {hi: 'नहीं', en: 'No'},
    say: (product: Product, counter: Counter): Line => {
      const {asks: offer, atAsked, suggest} = counter;
      const at = {hi: `${rupees(offer)} पर`, en: `At ${rupees(offer)}:`};
      return atAsked.status === 'safe' && suggest !== offer
        ? {
            hi: `${rupees(offer)} में भी आपकी कमाई है, पर पहले ${rupees(suggest)} कहिए।`,
            en: `You still earn at ${rupees(offer)}, but say ${rupees(suggest)} first.`,
          }
        : join(at, result(product, atAsked), words.counter.answer(counter));
    },
  },

  done: {
    ready: {hi: 'आपका कोटेशन तैयार है।', en: 'Your quote is ready.'},
    agreed: (price: number): Line => ({hi: `आपने ${rupees(price)} कहा।`, en: `You said ${rupees(price)}.`}),
    refused: (isLoss: boolean): Line =>
      isLoss
        ? {hi: 'आपने मना किया। नुकसान से यह बेहतर है।', en: 'You said no. That is better than a loss.'}
        : {hi: 'आपने मना किया।', en: 'You said no.'},
    joined: ({earns}: Group): Line => ({hi: `आप जुड़ गईं। इस ऑर्डर से ${rupees(earns)} कमाई।`, en: `You are in. This order earns you ${rupees(earns)}.`}),
    earns: ({profitPerWeek}: Deal): Line => ({hi: `हफ़्ते में ${rupees(profitPerWeek)} कमाई`, en: `You earn ${rupees(profitPerWeek)} a week`}),
    time: ({timePerWeek}: Deal): Line => ({hi: `और आपके समय के ${rupees(timePerWeek)}`, en: `and ${rupees(timePerWeek)} for your time`}),
    /** Nothing more about the money when she said no */
    say: (line: Line, deal?: Deal): Line => {
      if (!deal) return line;
      const [week, hours] = [words.done.earns(deal), words.done.time(deal)];
      return join(line, {hi: `${week.hi}, ${hours.hi}।`, en: `${week.en}, ${hours.en}.`});
    },
    notSent: {hi: 'यह एक डेमो है, इसलिए कुछ भेजा नहीं गया।', en: 'This is a demo, so nothing was sent.'},
    bigger: {hi: 'बड़ा ऑर्डर देखिए', en: 'See a bigger order'},
    lower: {hi: 'खरीदार कम दाम माँगे तो?', en: 'What if the buyer asks for less?'},
    another: {hi: 'दूसरी कारीगर', en: 'Another maker'},
  },
};
