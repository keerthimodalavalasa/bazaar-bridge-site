// Draft. A person who speaks this language must check it.
// Hindi is Meena's language. The buyer reads English. Every number comes from story.ts.
import {story, type Buyer} from './story';

export type Line = {hi: string; en: string};

const {seller, costs, counter, groupOrder, buyers} = story;
const nearest = buyers[0];

const product: Line = {hi: 'आम का अचार', en: seller.product};

// Name and reason in Hindi. The English is in story.ts.
const buyersInHindi: Record<Buyer['id'], {name: string; reason: string}> = {
  canteen: {name: 'कॉलेज कैंटीन', reason: 'आप हफ़्ते में जितना बनाती हैं, उतना ही चाहिए'},
  hostel: {name: 'छात्र हॉस्टल', reason: 'आपका दाम देते हैं'},
  hotel: {name: 'छोटा होटल', reason: 'सबसे ज़्यादा दाम, पर थोड़ा दूर'},
};

/** What she earns or loses on one kg, in words */
const result = (perKg: number): Line =>
  perKg < 0
    ? {hi: `हर किलो पर ₹${-perKg} का नुकसान होगा।`, en: `You would lose ₹${-perKg} on every kg.`}
    : {hi: `आप हर किलो पर ₹${perKg} कमाती हैं।`, en: `You earn ₹${perKg} on every kg.`};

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
      hi: `मैं आम का अचार बनाती हूँ, हफ़्ते में ${seller.kgPerWeek} किलो, एक किलो ₹${seller.pricePerKg} का।`,
      en: `I make mango pickle, ${seller.kgPerWeek} kg a week, ₹${seller.pricePerKg} per kg.`,
    },
    name: 'Bazaar Bridge',
    menu: 'Menu',
    how: {title: 'How it works', speak: 'Speak once', check: 'Check the cost', quote: 'Get the quote'},
    sum: `₹${seller.pricePerKg} - ₹${costs.totalPerKg} = ₹${costs.profitPerKg}`,
    no: {
      title: 'It says no to a bad price',
      bad: {price: `At ₹${counter.buyerAsks}`, result: `she loses ₹${-counter.resultPerKg} on every kg.`},
      good: {price: `At ₹${counter.suggest}`, result: `she earns ₹${counter.earnAtSuggested} on every kg.`},
    },
    real: {
      title: 'What is real',
      parts: [
        {
          title: 'Sample data today',
          text: 'Meena, the buyers and all the prices are made up. Every first voice note gives the same sample, and no quote is sent to anyone.',
        },
        {
          title: 'Voice choices today',
          text: 'After the first note you can speak instead of tapping. The browser turns those words into text, usually on the servers of its maker, and plain code finds the button you mean.',
        },
        {
          title: 'AI, in our design',
          text: 'Our own speech service, picking out the product, quantity and price, comparing products, and writing the words of the quote. This is not connected yet.',
        },
        {
          title: 'Plain code, in our design',
          text: 'Scoring buyers, and working out the cost, the profit, the lowest safe price and the group split. A language model can get a sum wrong, and she would pay for it. This is not connected yet either.',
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
      hi: 'पीला बटन दबाइए और बताइए कि आप क्या बनाती हैं, कितना बनाती हैं और दाम क्या है।',
      en: 'Tap the yellow button and tell me what you make, how much and your price.',
    },
    tryUnclear: {hi: 'अधूरी बात वाला नमूना देखिए', en: 'Try an unclear note'},
  },

  listening: {
    cancel: {hi: 'रद्द करें', en: 'Cancel'},
    note: {hi: 'डेमो: आपकी रिकॉर्डिंग इसी फ़ोन में रहती है', en: 'Demo: your recording stays on this phone'},
    sampleNote: {hi: 'डेमो: यह नमूना आवाज़ है', en: 'Demo: this is the sample voice note'},
    online: {hi: 'डेमो: ब्राउज़र आपकी बात इंटरनेट से समझता है', en: 'Demo: your browser understands your words online'},
    unsure: {hi: 'मैं समझ नहीं पाई। फिर से बोलिए या बटन दबाइए।', en: "I didn't understand. Speak again or tap a button."},
    noWords: {
      hi: 'मुझे कोई शब्द नहीं मिला। इंटरनेट देखिए, फिर बोलिए या बटन दबाइए।',
      en: 'No words reached me. Check your internet, then speak again or tap a button.',
    },
    heard: (said: string): Line => ({hi: `मैंने सुना: “${said}”`, en: 'What I heard'}),
    goesOn: {hi: 'डेमो: कुछ भी बोलिए, अगला कदम आएगा', en: 'Demo: any words go to the next step'},
    working: {hi: 'आपकी बात समझ रही हूँ', en: 'Understanding your note'},
    refused: {hi: 'माइक्रोफ़ोन बंद है। नमूना आवाज़ से आगे बढ़िए।', en: 'The microphone is off. Go on with the sample.'},
    useSample: {hi: 'नमूना आवाज़ चलाइए', en: 'Use the sample voice note'},
  },

  readback: {
    product,
    quantity: {hi: `हफ़्ते में ${seller.kgPerWeek} किलो`, en: `${seller.kgPerWeek} kg a week`},
    yes: {hi: 'हाँ, सही है', en: 'Yes, correct'},
    again: {hi: 'फिर से बोलिए', en: 'Say it again'},
    play: {hi: 'फिर से सुनिए', en: 'Play again'},
    note: {hi: 'डेमो: यहाँ हमेशा नमूना ही दिखता है', en: 'Demo: this always shows the sample'},
    price: {hi: `₹${seller.pricePerKg} प्रति किलो`, en: `₹${seller.pricePerKg} per kg`},
    say: {
      hi: `${product.hi}, हफ़्ते में ${seller.kgPerWeek} किलो, एक किलो ₹${seller.pricePerKg} का। क्या यह सही है?`,
      en: `${product.en}, ${seller.kgPerWeek} kg a week, ₹${seller.pricePerKg} per kg. Is that right?`,
    },
  },

  unclear: {
    say: {
      hi: 'दाम ठीक से सुनाई नहीं दिया। एक किलो का दाम कितना है?',
      en: "I didn't catch the price. How much for one kg?",
    },
  },

  card: {
    say: {hi: 'आपका प्रोडक्ट कार्ड तैयार है।', en: 'Your product card is ready.'},
    photo: {hi: 'आपकी फ़ोटो यहाँ', en: 'Your photo here'},
    find: {hi: 'खरीदार खोजिए', en: 'Find buyers'},
  },

  buyers: {
    show: {hi: 'तीन खरीदार मिले', en: 'Three buyers for you'},
    say: {
      hi: `मुझे तीन खरीदार मिले। सबसे पास एक कॉलेज कैंटीन है, ${nearest.km} किलोमीटर दूर।`,
      en: `I found three buyers. The nearest is a college canteen, ${nearest.km} km away.`,
    },
    which: {hi: 'कौन सा खरीदार? कैंटीन, हॉस्टल या होटल?', en: 'Which buyer? The canteen, the hostel or the hotel?'},
    best: {hi: 'सबसे सही', en: 'Best match'},
    name: (buyer: Buyer): Line => ({hi: buyersInHindi[buyer.id].name, en: buyer.name}),
    reason: (buyer: Buyer): Line => ({hi: buyersInHindi[buyer.id].reason, en: buyer.reason}),
    needs: (buyer: Buyer): Line => ({
      hi: `${buyer.km} किमी दूर, हफ़्ते में ${buyer.kgPerWeek} किलो`,
      en: `${buyer.km} km away, ${buyer.kgPerWeek} kg a week`,
    }),
    pays: (buyer: Buyer): Line => ({hi: `₹${buyer.paysUpTo} तक`, en: 'per kg, at most'}),
  },

  cost: {
    say: result(costs.profitPerKg),
    result,
    title: {hi: 'एक किलो का हिसाब', en: 'For one kg'},
    make: {hi: 'बनाने का खर्च', en: 'Making'},
    deliver: {hi: 'पहुँचाने का खर्च', en: 'Delivery'},
    total: {hi: 'कुल खर्च', en: 'Total cost'},
    price: {hi: 'आपका दाम', en: 'Your price'},
    makeQuote: {hi: 'कोटेशन बनाइए', en: 'Make the quote'},
  },

  quote: {
    // The buyer reads this part, so it is only in the buyer's language.
    forBuyer: (buyer: Buyer) => ({
      title: `Quote for ${buyer.name}`,
      rows: [
        ['From', seller.name],
        ['Product', seller.product],
        ['Quantity', `${buyer.kgPerWeek} kg a week`],
      ],
      price: ['Price', `₹${seller.pricePerKg} per kg`],
    }),
    listen: {hi: 'सुनिए', en: 'Listen'},
    send: {hi: 'खरीदार को भेजिए', en: 'Send to buyer'},
    change: {hi: 'कुछ बदलिए', en: 'Change something'},
    close: {hi: 'बंद करें', en: 'Close'},
    noInternet: {
      hi: 'इंटरनेट नहीं है। नेटवर्क देखकर फिर से दबाइए।',
      en: 'No internet. Check your network and tap again.',
    },
    say: (kgPerWeek: number): Line => ({
      hi: `मैं लिखूँगी: हफ़्ते में ${kgPerWeek} किलो, एक किलो ₹${seller.pricePerKg} का। क्या भेज दूँ?`,
      en: `I will offer ${kgPerWeek} kg a week at ₹${seller.pricePerKg}. Shall I send it?`,
    }),
  },

  group: {
    why: {
      hi: `आप हफ़्ते में ${seller.kgPerWeek} किलो बनाती हैं, इसलिए तीन लोग मिलकर ${groupOrder.kg} किलो पूरा करेंगी।`,
      en: `You make ${seller.kgPerWeek} kg a week, so three producers fill the ${groupOrder.kg} kg together.`,
    },
    wants: {
      hi: `छात्र हॉस्टल को इस हफ़्ते ${groupOrder.kg} किलो चाहिए`,
      en: `A student hostel wants ${groupOrder.kg} kg this week`,
    },
    share: {hi: `आपका हिस्सा: ${groupOrder.split[0].kg} किलो`, en: `Your share: ${groupOrder.split[0].kg} kg`},
    checked: {hi: 'यह आपके अपने खर्च से जाँचा गया है', en: 'Checked with your own costs'},
    // The other two are not real people, so they have no names
    people: [
      {hi: 'मीना', en: groupOrder.split[0].name},
      {hi: 'साथी 2', en: groupOrder.split[1].name},
      {hi: 'साथी 3', en: groupOrder.split[2].name},
    ],
    kilos: (kg: number): Line => ({hi: `${kg} किलो`, en: `${kg} kg`}),
    join: {hi: 'इस ऑर्डर में जुड़िए', en: 'Join this order'},
    notNow: {hi: 'अभी नहीं', en: 'Not now'},
    say: {
      hi: `एक हॉस्टल को इस हफ़्ते ${groupOrder.kg} किलो चाहिए। आप तीन लोग मिलकर इसे पूरा कर सकती हैं।`,
      en: `A hostel wants ${groupOrder.kg} kg this week. Three of you can fill it together.`,
    },
  },

  counter: {
    asks: {hi: `खरीदार ₹${counter.buyerAsks} प्रति किलो देना चाहते हैं`, en: `The buyer asks for ₹${counter.buyerAsks} per kg`},
    offered: {hi: `आपने ₹${counter.suggest} प्रति किलो का दाम रखा`, en: `You offered ₹${counter.suggest} per kg`},
    suggest: {hi: `मेरी सलाह: ₹${counter.suggest} प्रति किलो`, en: `I suggest ₹${counter.suggest} per kg`},
    why: {
      hi: `आपका खर्च ₹${costs.totalPerKg} है, इसलिए ₹${counter.lowestSafe} से कम पर मत बेचिए।`,
      en: `Your cost is ₹${costs.totalPerKg}, so your lowest safe price is ₹${counter.lowestSafe}.`,
    },
    offer: {hi: `₹${counter.suggest} का दाम दीजिए`, en: `Offer ₹${counter.suggest}`},
    another: {hi: 'कोई और दाम बताइए', en: 'Say another price'},
    onlyThis: {hi: `यह डेमो सिर्फ़ ₹${counter.suggest} जानता है`, en: `This demo only knows ₹${counter.suggest}`},
    noThanks: {hi: 'नहीं, धन्यवाद', en: 'No, thank you'},
    say: {
      hi: `₹${counter.buyerAsks} पर आपको हर किलो पर ₹${-counter.resultPerKg} का नुकसान होगा। मेरी सलाह है ₹${counter.suggest}।`,
      en: `At ₹${counter.buyerAsks} you lose ₹${-counter.resultPerKg} on every kg. I suggest ₹${counter.suggest}.`,
    },
  },

  done: {
    show: {
      hi: 'कोटेशन तैयार है। यह एक डेमो है, इसलिए कुछ भेजा नहीं गया।',
      en: 'Quote ready. This is a demo, so nothing was sent.',
    },
    say: {hi: 'आपका कोटेशन तैयार है।', en: 'Your quote is ready.'},
    bigger: {hi: 'बड़ा ऑर्डर देखिए', en: 'See a bigger order'},
  },
};
