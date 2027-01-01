<img src="public/favicon.svg" width="72" alt="">

# Bazaar Bridge

**Speak once. Get a safe quote.** A home producer says in Hindi what she makes. Bazaar Bridge finds her a bulk buyer, checks that the price covers her costs, and writes the quote.

**[Open the live demo](https://bazaar-bridge-site.vercel.app)** in Chrome, with the sound on.

Made by team Duthi for the GHCI 27 hackathon.

| She says it, and the page reads it back | It says no to a bad price | AI writes the quote, with her numbers |
| --- | --- | --- |
| <img src="docs/read-back.png" width="240" alt="The page shows mango pickle, 20 kg a week, ₹180 per kg, and asks if that is correct"> | <img src="docs/loss-warning.png" width="240" alt="Her cost is ₹155 and her price ₹150. A red warning says that she would lose ₹5 on every kg, and a button offers ₹165"> | <img src="docs/quote.png" width="240" alt="A short English message to a college canteen, and the same message in Hindi below it"> |

## The problem

We built this for Meena, a home producer we invented. She sells by the kilo. She may not read, and she has a basic phone. A bulk order looks like good news, but she can't easily tell if the price covers her costs, and she can't write a quote in English.

So she only has to speak and listen. Every line is read aloud in Hindi, the buttons are large, and she confirms her own numbers before they are used.

## Try it

**Online:** open the [live demo](https://bazaar-bridge-site.vercel.app) and tap "Try the demo". Speak or type a note from the table below. If the voice service isn't connected, the first screen says so, and "See the sample" shows the whole story.

**On your own computer:** you need [Node.js](https://nodejs.org) 22.18 or newer.

```
git clone https://github.com/keerthimodalavalasa/bazaar-bridge-site.git
cd bazaar-bridge-site
npm install
npm run dev
```

Open the address that it prints, in Chrome, with the sound on.

- **Without a key** you can see the sample story: tap "See the sample".
- **With a key** your own voice note works. Copy `env.example` to `.env`, put a key from [Sarvam AI](https://dashboard.sarvam.ai) in it, and start the site again.

Speak or type one of these. When the page asks for costs, answer 140 and then 15.

| Say or type | What happens |
| --- | --- |
| Mango pickle, 20 kg a week, ₹180 per kg | The college canteen is the best buyer, and she earns ₹25 on every kg |
| Mango pickle, 20 kg a week, ₹150 per kg | A warning: she would lose ₹5 on every kg. There is no quote, and ₹165 is offered as the safe price |
| Mango pickle, 20 kg a week | It asks one question, the price. "180" is enough as an answer |

A phone needs HTTPS for its microphone. The live demo has it. On the computer that runs the site, `localhost` works without it.

## What works, and what is sample data

- **Real:** her voice note, the question about a missing detail, her costs, the loss warning, the quote, the answer to a buyer who offers less, and the Hindi voice. They work for other foods and prices too, not only for the examples here.
- **Sample data:** the buyers and the other producers are made up, and the page always says "Sample data".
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
  money <-- "food and buyer,<br>no numbers" --> quote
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
| Sarvam AI `sarvam-105b` | Writes the quote in English and Hindi | The name of the food and the kind of buyer | No number of its own, and no claim she never made, such as "fresh" or "certified" |
| Sarvam AI `bulbul:v4-flash` | Reads every line aloud in Hindi | The sentence | `npm run check:voice` turns the sound back into words and compares the numbers |
| The browser's speech recognition | Lets her say a button instead of tapping it | Her voice, after the first note | It can only do what a button on the screen does |

**When something goes wrong**

- **An unclear answer** gets one question, with an example of how to answer. Nothing is guessed.
- **A quote that breaks the rules** is written once more. If that fails too, the page uses fixed wording and says that AI didn't write it.
- **A voice that is too slow** is replaced by the browser's own Hindi voice. A sentence is played only when all of it has arrived, so a bad connection can't cut a price in half.

## How the money is worked out

These rules are plain code in `src/logic/`, and the tests cover them.

- **Safe price:** her own cost for one kilo, making plus delivery, and at least ₹10 profit. Below it there is no quote.
- **Buyers:** only those who want her product and pay her price. They are scored out of 100: 50 for how much of her week they take, 30 for how near they are, and 20 for how far above her price they can go.
- **Counter-offer:** halfway between her price and the lowest she can take, rounded up to ₹5. It is never below her safe price.
- **Shared order:** if an order is too big for her, her kilos come first and then those of other producers. If some kilos are missing, the page says how many.
- **Batches:** "20 kilos for ₹2,800" is divided in code, not by the AI.

## Data

| Data | Where it comes from |
| --- | --- |
| Product, kilos, price, costs and the buyer's offer | What she says or types. It stays in the page and is gone when the page closes |
| Six buyers, two other producers and one shared order | Made up by us, in `src/data/story.ts` |
| Costs in the sample story | Made up by us, and labelled on the screen |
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
- When she says a button's name, the browser turns it into words. In Chrome that happens on the device if Hindi is downloaded. Otherwise it happens on the servers of the browser's maker.

**Responsible AI**

- She confirms her product, kilos, price and costs before they are used. The buyer's offer is shown and read back together with the answer, and she can change it.
- The page says which words AI wrote. She reads and hears the quote in Hindi before she agrees to it.
- The demo can be used by voice, by touch or with only a keyboard.

## Test results

Run on January 1, 2027, with Sarvam AI's live service.

| Test | Result |
| --- | --- |
| Unit tests: notes, costs, prices, screens, server and voice (`npm test`) | 98 of 98 pass |
| Typed notes and answers about money, understood right (`npm run check:notes`) | 37 of 37 |
| Quotes that follow our rules, for each sample buyer and food (`npm run check:quotes`) | 32 of 32 |
| Spoken sentences in which every number is right (`npm run check:voice`) | 45 of 45 |
| Scripted runs in Chrome at phone size, before the new design: spoken, typed, keyboard only, at a loss, without a key, without the AI service, without a microphone | 32 of 32 pass |
| The whole sample story in Chrome in the new design, at 10 screen sizes from 320 to 1920 pixels wide, with stand-in answers instead of the live service | 10 of 10 pass |
| A 28-second note is understood in | About 2 seconds |
| She hears an answer after | 0.5 to 1.4 seconds |

The spoken notes in these tests are computer-made Hindi voices, and the script for the Chrome runs isn't in this repository. When we sent many requests at once, a few answers came too late: 1 of 37 notes and 3 of 45 sentences. The page then asks her to try again, or uses the browser's voice.

**Not tested yet:** real people's voices, a real phone, a screen reader, and a Hindi speaker's check of all the texts.

## Limits

- The check for claims in a quote uses lists of words, so it can miss an unusual claim. It also can't tell if the Hindi and the English mean exactly the same.
- She hears only Hindi, and the buyer reads only English.
- Every quote is signed "Meena".
- Online, the limit on requests is for each visitor. There is no limit for all visitors together, so the Sarvam AI account should hold only a small balance.

## Cost and next steps

**One whole story costs about ₹2** at Sarvam AI's listed prices on January 1, 2027, before tax. Nearly all of it is the voice that reads about 950 letters aloud. Finding buyers and working out the money cost nothing, because they are plain code.

To use this for real, we would add these, in this order. None of them is built yet.

1. Real buyers and producers who agree to take part, in one town first.
2. Help with FSSAI registration and labels, in simple Hindi that a person has checked.
3. A way to send the quote, for example on WhatsApp.
4. More languages. The voice we use speaks ten Indian languages and English.

## Put it online

The site runs on [Vercel](https://vercel.com), with the functions in `api/` and the settings in `vercel.json`. They run in Mumbai, near the people who use them. We built and ran the functions with Vercel's own builder on a computer, not with the real AI service on Vercel itself yet.

1. In Vercel, add a new project from this repository. Keep the build settings that it finds.
2. In the project's environment variables, add `SARVAM_API_KEY` and mark it as sensitive.
3. In the project's firewall, add a rate limit rule: path starts with `/api/`, 60 requests in 60 seconds for each IP address. A whole story needs about 40 requests over a few minutes.
4. Deploy again, so that the functions get the key.

Without the key, the link still shows the sample story.

The same routes also work as one [Netlify](https://www.netlify.com) function. `netlify.toml` and `netlify/functions/api.mts` are ready for that, with the rate limit in the code.

## For developers

- `npm run check` runs lint, tests, types, the build and the size limits. The first screen may load at most 230 KB of JavaScript, for slow phones.
- `npm test` needs no key and no internet.
- `npm run check:notes`, `check:quotes` and `check:voice` use the key and cost a little. Real recordings can be added to the notes, as `scripts/check-notes.ts` explains. `npm run check:voice -- notes/voice` also saves the sounds, so you can listen to them.

| Folder | What is in it |
| --- | --- |
| `src/logic/` | Checking her words, and everything about money |
| `src/data/` | All texts in Hindi and English, and the sample data |
| `src/landing/` | The moving parts of the landing page |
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
| Anek Latin and Anek Devanagari, as our own small files in `src/fonts/` | SIL Open Font License 1.1 |
| Vite, TypeScript, Oxlint | MIT, Apache 2.0, MIT |

The pictures in `src/pictures/` were made with an AI image model. They show no real person, product or place.

The motion curves follow Emil Kowalski's design skill (MIT). The site was built with the help of an AI coding assistant.
