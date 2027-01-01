// The words of the quote are written by AI. This code decides if they may be used.
// The AI never gets her price or her kilos. It writes {price} and {quantity}, and the page puts the numbers in.
import {tidy, type Product} from './note.ts';

/** The same message twice: en is for the buyer, and hi is what she hears before it goes out */
export type QuoteText = {en: string; hi: string; /** Fixed words, not written by AI */ isStandard?: boolean};

// A star means: any ending. Each list is one word or phrase after another.
/** Numbers, weights and times in words. The blanks already hold the only numbers. */
const COUNTS = `one, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve, fifteen, twenty, thirty, forty, fifty, sixty, hundred*,
  thousand*, lakh*, dozen*, half, quarter, double, twice, first, second, per, percent*, kg, kgs, kilo*, gram*, rupee*, rs, inr, week*, day, days,
  daily, month*, year*, दो, तीन, चार, पाँच, पांच, छह, सात, आठ, नौ, दस, बारह, पंद्रह, बीस, पच्चीस, तीस, चालीस, पचास, सौ, हज़ार*, लाख*, दर्जन*, आधा, आधे,
  डेढ़, ढाई, दोगुना, पहला, पहले, पहली, प्रति, प्रतिशत, किलो*, ग्राम*, रुपय*, रुपए, हफ़्त*, सप्ताह*, दिन*, रोज़*, महीन*, साल, सालों`;
/** What she never said: about the food, about papers, and about the terms */
const CLAIMS = `fresh*, pure*, natural*, organic*, healthy, health, nutritious, hygien*, clean*, chemical*, preservative*, additive*, authentic*,
  genuine*, traditional*, premium, quality, best, finest, certif*, licen*, fssai, register*, approved, tested, safe*, award*, famous, popular,
  free, discount*, cheap*, lowest, affordable, guarantee*, warrant*, deliver*, send*, ship*, courier, pickup, today, tomorrow, immediately,
  always, never, payment*, pay, advance, credit, cash, upi, sample*, trial, refund*, return*, exclusive*, limited, whatsapp, call, phone, email,
  ताज़*, शुद्ध*, असली, प्राकृतिक*, जैविक*, ऑर्गेनिक*, सेहत*, स्वास्थ्य*, पौष्टिक*, स्वच्छ*, साफ़*, सफ़ाई*, केमिकल*, प्रिज़र्वेटिव*, मिलावट*, पारंपरिक*, परंपरागत*,
  प्रीमियम, क्वालिटी, गुणवत्ता*, सबसे, बेहतरीन, प्रमाण*, सर्टिफ*, लाइसेंस*, पंजीकृत*, पंजीकरण*, रजिस्टर*, मशहूर, मुफ़्त*, फ्री, छूट*, सस्त*, गारंटी*, डिलीवर*, पहुँच*, भेज*,
  आज, कल, तुरंत, हमेशा, भुगतान*, पेमेंट*, पैसे, एडवांस*, उधार*, नकद, सैंपल*, नमून*, वापस*, फ़ोन*, कॉल, व्हाट्सएप*`;

/** tidy() drops the star, so it is put back */
const tidyEntry = (entry: string) => tidy(entry) + (entry.trim().endsWith('*') ? '*' : '');
const FORBIDDEN = `${COUNTS}, ${CLAIMS}`.split(',').map(tidyEntry);

const BLANKS = ['{quantity}', '{price}'];
const LETTERS = {
  en: /^[a-z\s.,!?'":;()-]+$/i,
  hi: /^[\p{Script=Devanagari}\u0964\u200c\u200d\s.,!?'":;()-]+$/u, // and the full stop, which has no script of its own
};
const LONGEST = 320;

/** आम का अचार and आम के अचार are the same food */
const sameEndings = (text: string) => tidy(text).replace(/(^| )(का|की)(?= |$)/g, '$1के');

/** Why the text can't be used. Nothing means: it is fine. */
export function problemWith({en, hi}: QuoteText, product: Product): string | undefined {
  for (const [language, text] of [['en', en], ['hi', hi]] as const) {
    if (text.length < 40 || text.length > LONGEST) return `${language}: wrong length`;
    for (const blank of BLANKS) {
      if (text.split(blank).length !== 2) return `${language}: ${blank} must be there exactly once`;
    }
    const rest = BLANKS.reduce((left, blank) => left.replace(blank, ' '), text);
    // Hindi digits are in the Devanagari alphabet too, so numbers have a check of their own
    if (/\p{N}/u.test(rest) || !LETTERS[language].test(rest)) return `${language}: a number, a sign or another alphabet`;
    const name = ` ${sameEndings(product[language])} `;
    const all = ` ${sameEndings(rest)} `;
    if (!all.includes(name)) return `${language}: the product is missing`;
    // Her own name for the food may have any word in it, like "Pure ghee"
    const words = all.replaceAll(name, ' ');
    const found = FORBIDDEN.find((entry) => words.includes(entry.endsWith('*') ? ` ${entry.slice(0, -1)}` : ` ${entry} `));
    if (found) return `${language}: the word "${found}"`;
  }
}

/** Straight quotes, short dashes and single spaces, so that only real problems are left */
export const neat = (text: unknown): string =>
  typeof text !== 'string' ? '' : text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*[–—]\s*/g, ', ').replace(/\s+/g, ' ').trim();
