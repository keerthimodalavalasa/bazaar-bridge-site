<img src="public/favicon.svg" width="72" alt="">

# Bazaar Bridge

**Is her price too low?** Savitri sells 100 clay cups for ₹200. Clay, fuel, carrying and her own time cost her ₹230, so she loses ₹30 each time, and nobody has told her. Bazaar Bridge listens to a home maker in Hindi, adds up her costs, tells her what price to ask for, finds a buyer and writes the quote.

**[Open the live demo](https://bazaar-bridge-site.vercel.app)** in Chrome, with the sound on.

Made by team Duthi for the GHCI 27 hackathon.

| She says it, and the page reads it back | It tells her what she loses, and what to ask for | It writes the quote, with her numbers |
| --- | --- | --- |
| <img src="docs/read-back.png" width="240" alt="The page shows clay cups, 600 a week, ₹200 for 100 cups, and asks if that is right"> | <img src="docs/loss-warning.png" width="240" alt="She gets ₹200 and spends ₹230: clay and fuel ₹110, her time ₹105, carrying ₹15. A red line says that she loses ₹30, and a button offers ₹260"> | <img src="docs/quote.png" width="240" alt="A short English message to the station tea stall, ₹260 per 100, and the same message in Hindi below it"> |

## The problem

A woman who makes things at home often sets her price by what others ask. She counts the clay or the flour, but not the hours, the gas or the trip to the market. A bulk order looks like good news, but it can make a loss bigger. She may not read, and she can't write a quote in English.

So she only has to speak and listen. Every line is read aloud in Hindi, the buttons are large, and she confirms her own numbers before they are used. Each screen answers three things in rupees: what she earns or loses, why, and what to do.

## Try it

**Online:** open the [live demo](https://bazaar-bridge-site.vercel.app). Pick one of the six makers and tap "Try it as Savitri", or tap "Use your own voice". The six makers work also when the AI service can't be reached.

| Maker | Sells | What happens |
| --- | --- | --- |
| Savitri, Varanasi | 100 clay cups for ₹200 | She loses ₹30. The safe price is ₹260 |
| Phulmani, Khunti | 100 sal leaf plates for ₹150 | She earns ₹25 |
| Farida, Bagru | A block-print dupatta for ₹320 | She keeps only ₹20. The safe price is ₹335 |
| Geeta, Ajmer | A marigold garland for ₹30 | She earns ₹5 |
| Sunita, Nalanda | Oyster mushrooms for ₹160 per kg | She earns ₹36 |
| Rehana, Gaya | Incense sticks for ₹120 per kg | She loses ₹18, and no buyer pays even her cost. The page says so, and writes no quote |

All six are made up by us, with their costs and prices.

**On your own computer:** you need [Node.js](https://nodejs.org) 22.18 or newer.

```
git clone https://github.com/keerthimodalavalasa/bazaar-bridge-site.git
cd bazaar-bridge-site
npm install
npm run dev
```

Open the address that it prints, in Chrome, with the sound on.

- **Without a key** the six makers work.
- **With a key** your own voice note works too. Copy `env.example` to `.env`, put a key from [Sarvam AI](https://dashboard.sarvam.ai) in it, and start the site again.

Tap "Use your own voice" and speak or type one of these. When the page asks for costs, answer 120, then 40 minutes, then 10.

| Say or type | What happens |
| --- | --- |
| Papad, 20 kg a week, ₹200 per kg | The college canteen is the best buyer, and she earns ₹30 on every kg |
| Papad, 20 kg a week, ₹160 per kg | She would lose ₹10 on every kg. There is no quote, and ₹190 is offered as the safe price |
| Papad, 20 kg a week | It asks one question, the price. "200" is enough as an answer |

A phone needs HTTPS for its microphone. The live demo has it. On the computer that runs the site, `localhost` works without it.

## What works, and what is sample data

- **Real:** her voice note, the question about a missing detail, her costs and her time, the loss warning, the quote, the answer to a buyer who offers less, and the Hindi voice. They work for other goods and prices too, not only for the examples here. Her own note has to be in kilos. Pieces, like cups or garlands, work only for the six makers.
- **Sample data:** the six makers, the buyers and the other producers are made up, and the page always says "Sample data".
- **Not built:** no quote is sent to anyone. There are no real buyers, payments, deliveries or WhatsApp messages.

If the AI service can't be reached, the page says so and offers the sample, labelled as the sample. It never switches to it silently.

## Architecture

```mermaid
flowchart LR
  subgraph phone["Her phone: the web page"]
    say["<b>1. She speaks or types</b><br>and confirms her numbers"]
    money["<b>2. Plain code works out the money</b><br>and puts her numbers in the quote"]
    hear["<b>3. She hears every line</b><br>in Hindi"]
  end
  subgraph server["Our server: only it has the key"]
    note["<b>/api/note</b><br>keeps only what she really said"]
    quote["<b>/api/quote</b><br>refuses numbers and claims"]
    speak["<b>/api/speak</b><br>takes only short Hindi lines"]
  end
  subgraph sarvam["Sarvam AI"]
    stt["<b>saaras:v4</b><br>speech to text"]
    llm["<b>sarvam-105b</b><br>language model"]
    tts["<b>bulbul:v4-flash</b><br>text to speech"]
  end
  say <-- "her words" --> note
  money <-- "product and buyer,<br>no numbers" --> quote
  hear <-- "one sentence" --> speak
  note <--> stt
  note <--> llm
  quote <--> llm
  speak <--> tts
```

AI understands her, writes words and speaks. It never decides about money. A language model can get a sum wrong, and she would pay for it.

The page uses React, TypeScript, Vite and the Astryx design system. The server part is three routes in `server/`, with no database. On a computer they run inside the Vite server, and online as three Vercel functions.

## AI models

| Model | Its job | What it gets | What plain code checks |
| --- | --- | --- | --- |
| Sarvam AI `saaras:v4` | Turns Hindi or English speech into words | Her recording | The page shows what it heard, and she confirms the details |
| Sarvam AI `sarvam-105b` | Picks out the product, the kilos, the price and her costs | Her words | Each number and the product name must really be in her words. If not, it is dropped and the page asks |
| Sarvam AI `sarvam-105b` | Writes the quote in English and Hindi | The name of the product and the kind of buyer | No number of its own, and no claim she never made, such as "fresh" or "certified" |
| Sarvam AI `bulbul:v4-flash` | Reads every line aloud in Hindi | The sentence | `npm run check:voice` turns the sound back into words and compares the numbers |
| The browser's speech recognition | Lets her say a button instead of tapping it | Her voice, after the first note | It can only do what a button on the screen does |

**When something goes wrong**

- **An unclear answer** gets one question, with an example of how to answer. Nothing is guessed.
- **A quote that breaks the rules** is written once more. If that fails too, the page uses fixed wording and says that AI didn't write it.
- **A voice that is too slow** is replaced by the browser's own Hindi voice. A sentence is played only when all of it has arrived, so a bad connection can't cut a price in half.

## How the money is worked out

These rules are plain code in `src/logic/`, and the tests cover them.

- **Her cost:** what goes in, her own time, and carrying, for one kilo, one piece or 100 small pieces. The page suggests ₹60 for an hour of her time, says that it is only a suggestion, and lets her change it.
- **Why it can be a loss with money in her hand:** the page also shows what is left without counting her time, and what that pays her for one hour. Savitri has ₹75 left from 100 cups, which is ₹43 an hour.
- **Safe price:** at least ₹10 of every ₹100 stays hers after all of that, rounded up to ₹5, or to ₹1 for a price under ₹100. Below it there is no quote.
- **Buyers:** only those who want her product and pay her price. They are scored out of 100: 50 for how much of her week they take, 30 for how near they are, and 20 for how far above her price they can go.
- **Counter-offer:** halfway between her price and the lowest she can take, rounded up in the same way. It is never below her safe price.
- **Shared order:** if an order is too big for her, her part comes first and then those of other makers. If something is missing, the page says how much. She sees an order only if its price is safe for her.
- **Batches:** "20 kilos for ₹2,800" is divided in code, not by the AI.

## Data

| Data | Where it comes from |
| --- | --- |
| Product, kilos, price, costs, time and the buyer's offer | What she says or types. It stays in the page and is gone when the page closes |
| Six makers, with their notes and costs | Made up by us, in `src/data/makers.ts`, and labelled on the screen |
| 22 buyers and the shared orders | Made up by us, in `src/data/story.ts` |
| Test notes | Written by us, in `scripts/check-notes.ts` |

We used no outside dataset and trained no model.

## Security, privacy and responsible AI

**Security**

- The key is only on the server: in `.env`, which Git ignores, or in Vercel's settings. `npm run check:push` looks for keys in every commit.
- The server routes refuse requests from other websites, content that is too big, and content of the wrong kind. Online, a firewall rule has to limit how many requests each visitor can make, as [Put it online](#put-it-online) explains.
- Instructions hidden in a note can't change a price, because code accepts only numbers that are in her words, and she confirms them.

**Where her words go**

- Her notes and answers go to Sarvam AI to be understood. So do the lines that are read aloud, with her product, price, costs and profit in them. The first screen says so before she speaks.
- Our server doesn't store or log what she says or hears. Online, her words pass through Vercel's servers on the way to Sarvam AI.
- [Sarvam AI's privacy policy](https://www.sarvam.ai/privacy-policy) says that it may train its models on what it receives, unless the owner of the key opts out in the account settings.
- The letters (fonts) come from Google Fonts, so Google sees the address of each visitor's computer.
- When she says a button's name, the browser turns it into words. In Chrome that happens on the device if Hindi is downloaded. Otherwise it happens on the servers of the browser's maker.

**Responsible AI**

- She confirms her product, kilos, price and costs before they are used. The buyer's offer is shown and read back together with the answer, and she can change it.
- The page says which words AI wrote. She reads and hears the quote in Hindi before she agrees to it.
- The demo can be used by voice, by touch or with only a keyboard.

## Test results

**This version**, run on January 2, 2027, with stand-in answers instead of the live service:

| Test | Result |
| --- | --- |
| Unit tests: notes, costs, time, prices, screens, server and voice (`npm test`) | 114 of 114 pass |
| All six makers in Chrome, from the first screen to the last, at 360 × 740 and 1280 × 720 pixels | 12 of 12 pass |
| A typed note with her own costs, a failing AI service, keyboard only, and reduced motion, in Chrome | 4 of 4 pass |

**The version before**, run on January 1, 2027, with Sarvam AI's live service. Since then the instructions for writing a quote have changed, and the page says new lines. These tests have to run again when the account has credit.

| Test | Result |
| --- | --- |
| Typed notes and answers about money, understood right (`npm run check:notes`) | 37 of 37 |
| Quotes that follow our rules, for each sample buyer and food (`npm run check:quotes`) | 32 of 32 |
| Spoken sentences in which every number is right (`npm run check:voice`) | 45 of 45 |
| Scripted runs in Chrome at phone size: spoken, typed, keyboard only, at a loss, without a key, without the AI service, without a microphone | 32 of 32 pass |
| A 28-second note is understood in | About 2 seconds |
| She hears an answer after | 0.5 to 1.4 seconds |

The spoken notes in these tests are computer-made Hindi voices, and the script for the Chrome runs isn't in this repository. When we sent many requests at once, a few answers came too late: 1 of 37 notes and 3 of 45 sentences. The page then asks her to try again, or uses the browser's voice.

**Not tested yet:** real people's voices, a real phone, a screen reader, and a Hindi speaker's check of all the texts.

## Limits

- The check for claims in a quote uses lists of words, so it can miss an unusual claim. It also can't tell if the Hindi and the English mean exactly the same.
- She hears only Hindi, and the buyer reads only English.
- A quote from your own note has no name under it.
- Her own note has to be in kilos.
- Online, the limit on requests is for each visitor. There is no limit for all visitors together, so the Sarvam AI account should hold only a small balance.

## Cost and next steps

**One whole story costs about ₹2** at Sarvam AI's listed prices on January 1, 2027, before tax. Nearly all of it is the voice that reads about 1,000 letters aloud. Finding buyers and working out the money cost nothing, because they are plain code.

To use this for real, we would add these, in this order. None of them is built yet.

1. Real buyers and producers who agree to take part, in one town first.
2. Her own notes in pieces, not only in kilos.
3. Help with FSSAI registration and labels for food, in simple Hindi that a person has checked.
4. A way to send the quote, for example on WhatsApp.
5. More languages. The voice we use speaks ten Indian languages and English.

## Put it online

The site runs on [Vercel](https://vercel.com), with the functions in `api/` and the settings in `vercel.json`. They run in Mumbai, near the people who use them. We built and ran the functions with Vercel's own builder on a computer, not with the real AI service on Vercel itself yet.

1. In Vercel, add a new project from this repository. Keep the build settings that it finds.
2. In the project's environment variables, add `SARVAM_API_KEY` and mark it as sensitive.
3. In the project's firewall, add a rate limit rule: path starts with `/api/`, 60 requests in 60 seconds for each IP address. A whole story needs about 35 requests over a few minutes.
4. Deploy again, so that the functions get the key.

Without the key, the link still shows the six makers.

The same routes also work as one [Netlify](https://www.netlify.com) function. `netlify.toml` and `netlify/functions/api.mts` are ready for that, with the rate limit in the code.

## For developers

- `npm run check` runs lint, tests, types, the build and the size limits. The first screen may load at most 230 KB of JavaScript, for slow phones.
- `npm test` needs no key and no internet.
- `npm run check:notes`, `check:quotes` and `check:voice` use the key and cost a little. Real recordings can be added to the notes, as `scripts/check-notes.ts` explains. `npm run check:voice -- notes/voice` also saves the sounds, so you can listen to them.

| Folder | What is in it |
| --- | --- |
| `src/logic/` | Checking her words, and everything about money |
| `src/data/` | All texts in Hindi and English, and the sample data |
| `src/pictures/` | The six goods, each in two sizes |
| `src/services/` | Recording, and the calls from the page to our server |
| `server/` | The three routes, and the calls to Sarvam AI |
| `api/` | The same routes as Vercel functions |
| `netlify/` | The same routes as one Netlify function |
| `tests/`, `scripts/` | The unit tests, and the live checks |

## Made with

Speech to text, the language model and the Hindi voice are services of Sarvam AI, used through their API.

| What | Licence |
| --- | --- |
| React and React DOM | MIT |
| Astryx by Meta: core, neutral theme and command line tool | MIT |
| StyleX | MIT |
| Host Grotesk and Poppins, from Google Fonts | SIL Open Font License 1.1 |
| Vite, TypeScript, Oxlint | MIT, Apache 2.0, MIT |

The pictures in `src/pictures/` are 3D models that we made with code, in three.js. They show no real product.

The motion curves follow Emil Kowalski's design skill (MIT). The site was built with the help of an AI coding assistant.
