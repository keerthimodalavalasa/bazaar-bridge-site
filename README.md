# Bazaar Bridge website

A home producer speaks one voice note, and Bazaar Bridge finds her a bulk buyer and writes a quote that covers her costs. This is the website for our GHCI 27 hackathon entry.

## What works today

**The first voice note is real.** She speaks or types what she makes, in Hindi or English. The page reads back the product, the kilos and the price, and asks one question if something is missing.

**Every screen after it uses her numbers.** Plain code finds buyers for her product who pay her price, works out what she earns, shares a big order with other producers, and suggests an answer when a buyer asks for less. Below her safe price there is no quote: the page warns her and suggests a price that is safe.

**The people around her are sample data.** The buyers, her costs and the other producers are made up, and no quote is sent to anyone. The page doesn't ask for her own costs yet, and it says so.

## How a note is understood

1. The page sends the clip to our own server route, `/api/note`. Only the server has the key.
2. Sarvam AI's `saaras:v4` turns speech into words.
3. Sarvam AI's `sarvam-105b` picks out the product, quantity and price, and names the product in Hindi and English, so "nimbu ka achar" finds the buyers for lemon pickle.
4. Plain code in `src/logic/note.ts` checks that each number and the product name are really in her words. Anything else is dropped, and the page asks for it. An answer with only a number, such as "180", doesn't need the second model.
5. She confirms the read-back before anything else happens.

If the service can't be reached, the page says so and offers the sample, labelled as the sample.

## How the money is worked out

No AI model calculates or changes a price. These rules are in `src/logic/price.ts` and `src/logic/deal.ts`, and the tests cover them.

- **Safe price:** her cost for one kilo, plus at least ₹10 profit.
- **Buyers:** only those who want her product and pay her price. They are scored out of 100: 50 for how much of her week they take, 30 for how near they are, and 20 for how far above her price they can go.
- **Counter-offer:** halfway between her price and the lowest she can take, rounded up to ₹5. It is never below her safe price.
- **Shared order:** her kilos first, then the other producers. If some kilos are missing, the page says how many.

## Where her voice goes

- The first note, and each answer to a question, goes to Sarvam AI. The page says so before she speaks. Our server doesn't store or log it.
- After that she can say which button she wants. If Hindi is downloaded in Chrome, that happens on the device. Otherwise the browser does it on its maker's servers while the microphone is on.

## Run it

You need Node.js 22.18 or newer.

```
npm install
npm run dev
```

The address ending in `#demo` opens the chat.

Without a key you can see the sample story. For real voice notes, copy `env.example` to `.env`, put a key from [Sarvam AI](https://dashboard.sarvam.ai) in it, and start the site again. A phone needs HTTPS for the microphone, and `localhost` works without it.

## Tests

- `npm test` checks the note logic, the prices, the order of the screens and the server route. It needs no key.
- `npm run check:notes` sends 20 typed test notes to Sarvam AI and counts the right answers. It needs a key. Real recordings can be added, as `scripts/check-notes.ts` explains.

## Made with

Speech to text and the language model are services of Sarvam AI, used through their API.

| What | Licence |
| --- | --- |
| React and React DOM | MIT |
| Astryx by Meta: core, neutral theme and command line tool | MIT |
| StyleX | MIT |
| Anek Latin, through Fontsource | SIL Open Font License 1.1 |
| Vite, TypeScript, Oxlint | MIT, Apache 2.0, MIT |

The motion curves follow Emil Kowalski's design skill (MIT). The site was built with the help of an AI coding assistant.
