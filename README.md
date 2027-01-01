# Bazaar Bridge website

A home producer speaks one voice note, and Bazaar Bridge finds her a bulk buyer and writes a quote that covers her costs. This is the website for our GHCI 27 hackathon entry.

## What works today

**The first voice note is real.** She speaks or types what she makes, in Hindi or English. The page reads back the product, the kilos and the price, and asks one question if something is missing.

**Every screen after it uses her numbers.** Plain code finds buyers for her product who pay her price, and shares a big order with other producers.

**It asks what one kilo costs her.** First making it, then delivering it, by voice or typed. She can also say what a whole batch costs, such as "20 kilos for ₹2,800", and plain code divides it. Both numbers are read back, and she confirms them before she sees a profit. Below her safe price there is no quote: the page warns her and suggests a price that is safe, or says that no buyer pays one.

**AI writes the quote, and code guards it.** The buyer gets a short English message that suits them, and she reads and hears the same message in Hindi before it goes out. The model never gets her price or her kilos.

**It speaks to her in Hindi.** A Sarvam AI voice reads every answer aloud, with her numbers in it. If it can't be reached, the browser's own voice reads the line, and the words are always on the screen too.

**It answers a buyer who asks for less.** She says or types what the buyer offers, and the page works out what to answer.

**The people around her are sample data.** The buyers and the other producers are made up, and no quote is sent to anyone. Only the sample note comes with sample costs, and the page says so.

## How a note is understood

1. The page sends the clip to our own server route, `/api/note`. Only the server has the key.
2. Sarvam AI's `saaras:v4` turns speech into words.
3. Sarvam AI's `sarvam-105b` picks out the product, quantity and price, and names the product in Hindi and English, so "nimbu ka achar" finds the buyers for lemon pickle.
4. Plain code in `src/logic/note.ts` checks that each number and the product name are really in her words. Anything else is dropped, and the page asks for it. An answer with only a number, such as "180", doesn't need the second model.
5. She confirms the read-back before anything else happens.

Her costs and a buyer's offer work the same way, in `src/logic/amount.ts`. A simple answer such as "₹140" needs no second model, and a typed one needs no internet. If the amount isn't clear, or is for a trip or a packet, the page asks again and gives an example.

If the service can't be reached, the page says so and offers the sample, labelled as the sample.

## How the quote is written

1. Our server asks `sarvam-105b` for the message in English and Hindi. It sends only the name of the food and the kind of buyer.
2. The model writes `{quantity}` and `{price}` where the numbers go.
3. Plain code in `src/logic/quote.ts` refuses a text with any number of its own, in digits or words, and a text with a claim or promise that she never made, such as "fresh", "certified" or "free delivery". The model gets one more try.
4. The page puts her confirmed numbers in the blanks. If there is no usable text, or no internet, the quote has our fixed wording, and it says so.

The check works with lists of words, so it can miss an unusual claim. It can't check that the Hindi and the English mean the same, only that both name the food and have both blanks.

## How the page speaks

1. The page sends the Hindi line, sentence by sentence, to our server route, `/api/speak`. Other websites can't use it.
2. Sarvam AI's `bulbul:v4-flash` reads it aloud, a little slower than normal.
3. The page keeps the sound until it is closed, so "Play again" starts at once.
4. Without a key or internet, or if the sound takes too long, the browser's own Hindi voice reads the line. A sound is played only when all of it has arrived, so a bad connection can't cut a price in half. If she goes on or turns the microphone on first, a late sentence isn't played.

## How the money is worked out

No AI model calculates or changes a price. These rules are in `src/logic/price.ts` and `src/logic/deal.ts`, and the tests cover them.

- **Safe price:** her own cost for one kilo, making plus delivery, and at least ₹10 profit.
- **Buyers:** only those who want her product and pay her price. They are scored out of 100: 50 for how much of her week they take, 30 for how near they are, and 20 for how far above her price they can go.
- **Counter-offer:** halfway between her price and the lowest she can take, rounded up to ₹5. It is never below her safe price. If the buyer offers her price or more, the answer is yes.
- **Shared order:** her kilos first, then the other producers. If some kilos are missing, the page says how many.

## Where her voice goes

- The first note, and each answer to a question, goes to Sarvam AI. The page says so before she speaks. Our server doesn't store or log it.
- The lines that the page reads aloud go to Sarvam AI too. They have her product, price, costs and profit in them, but not her name. Our server doesn't store or log them.
- To write the quote, the model gets only the name of the food and the kind of buyer.
- After the first note she can say which button she wants. If Hindi is downloaded in Chrome, that happens on the device. Otherwise the browser does it on its maker's servers while the microphone is on.

## Run it

You need Node.js 22.18 or newer.

```
npm install
npm run dev
```

The address ending in `#demo` opens the chat.

Without a key you can see the sample story. For real voice notes, copy `env.example` to `.env`, put a key from [Sarvam AI](https://dashboard.sarvam.ai) in it, and start the site again. A phone needs HTTPS for the microphone, and `localhost` works without it.

## Tests

- `npm test` checks the note logic, her costs, the prices, the order of the screens and the server route. It needs no key.
- `npm run check:quotes` asks Sarvam AI for a quote for every sample buyer and food, 32 in all, prints them, and counts how many pass the check.
- `npm run check:voice` has Sarvam AI read 45 sentences with numbers aloud, turns the sound back into words, and checks that every number is still right. With a folder name it also saves the sounds: `npm run check:voice -- notes/voice`.
- `npm run check:notes` sends 20 typed test notes and 17 answers about money to Sarvam AI and counts the right answers. It needs a key. Real recordings can be added, as `scripts/check-notes.ts` explains.

## Made with

Speech to text, the language model and the Hindi voice are services of Sarvam AI, used through their API.

| What | Licence |
| --- | --- |
| React and React DOM | MIT |
| Astryx by Meta: core, neutral theme and command line tool | MIT |
| StyleX | MIT |
| Anek Latin, through Fontsource | SIL Open Font License 1.1 |
| Vite, TypeScript, Oxlint | MIT, Apache 2.0, MIT |

The motion curves follow Emil Kowalski's design skill (MIT). The site was built with the help of an AI coding assistant.
