// SAMPLE DATA: six made-up makers, so that visitors can try the app with very different goods.
// Draft. A person who speaks Hindi must check the Hindi.
import type {Heard, Unit} from '../logic/note.ts';
import type {Costs} from '../logic/price.ts';

type InBoth = {hi: string; en: string};
export type MakerId = 'cups' | 'plates' | 'dupattas' | 'garlands' | 'mushrooms' | 'incense';
export type Maker = {
  id: MakerId;
  /** The colour of the page while she sells */
  ground: string;
  name: InBoth;
  place: InBoth;
  note: Heard;
  /** Her note in English, for visitors */
  saidEn: string;
  costs: Costs;
  /** What the cost of making is for */
  making: InBoth;
};

const perHundred = (hi: string, one: string, many: string): Unit => ({
  lot: 100, one: {hi, en: one}, many: {hi, en: many}, onEach: {hi: `हर 100 ${hi} पर`, en: `on every 100 ${many}`},
});
const costs = (make: number, minutes: number, deliver: number): Costs => ({make, minutes, rate: 60, deliver, isSample: true});

export const makers: readonly Maker[] = [
  {
    id: 'cups', ground: '#8fbcff', name: {hi: 'सावित्री', en: 'Savitri'}, place: {hi: 'वाराणसी', en: 'Varanasi'},
    note: {
      isSample: true,
      said: 'मैं कुल्हड़ बनाती हूँ, हफ़्ते में 600, और 100 कुल्हड़ ₹200 के देती हूँ।',
      details: {
        product: {hi: 'कुल्हड़', en: 'Clay cups', kind: 'clay_cups', unit: perHundred('कुल्हड़', 'cup', 'cups')},
        perWeek: 600, price: 200,
      },
    },
    saidEn: 'I make clay cups, 600 a week, and sell 100 for ₹200.',
    costs: costs(110, 105, 15), making: {hi: 'मिट्टी और ईंधन', en: 'Clay and fuel'},
  },
  {
    id: 'plates', ground: '#ffb3d1', name: {hi: 'फूलमनी', en: 'Phulmani'}, place: {hi: 'खूँटी', en: 'Khunti'},
    note: {
      isSample: true,
      said: 'मैं साल के पत्तों से पत्तल बनाती हूँ, हफ़्ते में 1,000, और 100 पत्तल ₹150 के देती हूँ।',
      details: {
        product: {hi: 'साल के पत्तल', en: 'Sal leaf plates', kind: 'leaf_plates', unit: perHundred('पत्तल', 'plate', 'plates')},
        perWeek: 1000, price: 150,
      },
    },
    saidEn: 'I make plates from sal leaves, 1,000 a week, and sell 100 for ₹150.',
    costs: costs(40, 75, 10), making: {hi: 'पत्ते और सींक', en: 'Leaves and pins'},
  },
  {
    id: 'dupattas', ground: '#ff9142', name: {hi: 'फ़रीदा', en: 'Farida'}, place: {hi: 'बगरू', en: 'Bagru'},
    note: {
      isSample: true,
      said: 'मैं ठप्पे से दुपट्टे छापती हूँ, हफ़्ते में 12, और एक दुपट्टा ₹320 का देती हूँ।',
      details: {
        product: {
          hi: 'ठप्पा छपाई के दुपट्टे', en: 'Block-print dupattas', kind: 'dupattas',
          unit: {
            lot: 1, one: {hi: 'दुपट्टा', en: 'dupatta'}, many: {hi: 'दुपट्टे', en: 'dupattas'},
            onEach: {hi: 'हर दुपट्टे पर', en: 'on every dupatta'},
          },
        },
        perWeek: 12, price: 320,
      },
    },
    saidEn: 'I block-print dupattas, 12 a week, and sell one for ₹320.',
    costs: costs(170, 120, 10), making: {hi: 'कपड़ा और रंग', en: 'Cloth and dye'},
  },
  {
    id: 'garlands', ground: '#b79bff', name: {hi: 'गीता', en: 'Geeta'}, place: {hi: 'अजमेर', en: 'Ajmer'},
    note: {
      isSample: true,
      said: 'मैं गेंदे की माला बनाती हूँ, हफ़्ते में 150, और एक माला ₹30 की देती हूँ।',
      details: {
        product: {
          hi: 'गेंदे की मालाएँ', en: 'Marigold garlands', kind: 'garlands',
          unit: {
            lot: 1, one: {hi: 'माला', en: 'garland'}, many: {hi: 'मालाएँ', en: 'garlands'},
            onEach: {hi: 'हर माला पर', en: 'on every garland'},
          },
        },
        perWeek: 150, price: 30,
      },
    },
    saidEn: 'I string marigold garlands, 150 a week, and sell one for ₹30.',
    costs: costs(14, 10, 1), making: {hi: 'फूल और धागा', en: 'Flowers and thread'},
  },
  {
    id: 'mushrooms', ground: '#35b8ac', name: {hi: 'सुनीता', en: 'Sunita'}, place: {hi: 'नालंदा', en: 'Nalanda'},
    note: {
      isSample: true,
      said: 'मैं घर पर ढींगरी मशरूम उगाती हूँ, हफ़्ते में 15 किलो, और एक किलो ₹160 का देती हूँ।',
      details: {product: {hi: 'ढींगरी मशरूम', en: 'Oyster mushrooms', kind: 'mushrooms'}, perWeek: 15, price: 160},
    },
    saidEn: 'I grow oyster mushrooms at home, 15 kg a week, and sell one kg for ₹160.',
    costs: costs(65, 45, 14), making: {hi: 'भूसा, बीज और थैली', en: 'Straw, spawn and bags'},
  },
  {
    id: 'incense', ground: '#f1f1ee', name: {hi: 'रेहाना', en: 'Rehana'}, place: {hi: 'गया', en: 'Gaya'},
    note: {
      isSample: true,
      said: 'मैं अगरबत्ती बनाती हूँ, हफ़्ते में 25 किलो, और एक किलो ₹120 का देती हूँ।',
      details: {product: {hi: 'अगरबत्ती', en: 'Incense sticks', kind: 'incense'}, perWeek: 25, price: 120},
    },
    saidEn: 'I roll incense sticks, 25 kg a week, and sell one kg for ₹120.',
    costs: costs(72, 60, 6), making: {hi: 'तीली और मसाला', en: 'Sticks and powder'},
  },
];

/** The maker whose sample note this is. A note that a visitor spoke or typed has none. */
export const makerOf = (note?: Heard): Maker | undefined =>
  note?.isSample ? makers.find((maker) => maker.note.details.product?.kind === note.details.product?.kind) : undefined;
