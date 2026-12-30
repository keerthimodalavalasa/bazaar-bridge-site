# Bazaar Bridge website

A home producer speaks one voice note, and Bazaar Bridge finds her a bulk buyer and writes a quote that covers her costs. This is the website for our GHCI 27 hackathon entry.

**Everything here uses sample data.** Meena, the buyers and the prices are made up. No buyer matching or pricing code is connected in this folder, and no quote is sent to anyone.

After the first voice note, visitors can say which button they want. If Hindi is downloaded in Chrome, that happens on the device. Otherwise Chrome and Edge do it on their own servers, so the voice goes there while the microphone is on. No key is needed. The first voice note always gives the sample.

## Run it

You need Node.js 22.13 or newer.

```
npm install
npm run dev
```

The address ending in `#demo` opens the chat.

## Made with

| What | Licence |
| --- | --- |
| React and React DOM | MIT |
| Astryx by Meta: core, neutral theme and command line tool | MIT |
| StyleX | MIT |
| Anek Latin, through Fontsource | SIL Open Font License 1.1 |
| Vite, TypeScript, Oxlint | MIT, Apache 2.0, MIT |

The motion curves follow Emil Kowalski's design skill (MIT). The site was built with the help of an AI coding assistant.
