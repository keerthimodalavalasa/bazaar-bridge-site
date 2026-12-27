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

export const words = {
  sampleData: 'Sample data',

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
    say: {hi: `आप हर किलो पर ₹${costs.profitPerKg} कमाती हैं।`, en: `You earn ₹${costs.profitPerKg} on every kg.`},
  },

  quote: {
    // The buyer reads this one, so it is only in the buyer's language.
    forBuyer: (kgPerWeek: number) =>
      `${seller.name} offers ${kgPerWeek} kg of ${seller.product.toLowerCase()} a week at ₹${seller.pricePerKg} per kg.`,
    say: (kgPerWeek: number): Line => ({
      hi: `मैं हफ़्ते में ${kgPerWeek} किलो, ₹${seller.pricePerKg} किलो के दाम पर देने की बात लिखूँगी। क्या भेज दूँ?`,
      en: `I will offer ${kgPerWeek} kg a week at ₹${seller.pricePerKg}. Shall I send it?`,
    }),
  },

  group: {
    say: {
      hi: `एक हॉस्टल को इस हफ़्ते ${groupOrder.kg} किलो चाहिए। आप तीन लोग मिलकर इसे पूरा कर सकती हैं।`,
      en: `A hostel wants ${groupOrder.kg} kg this week. Three of you can fill it together.`,
    },
  },

  counter: {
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
  },
};
