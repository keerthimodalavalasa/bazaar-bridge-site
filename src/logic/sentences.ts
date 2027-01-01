/** A line is read aloud sentence by sentence, so the first one is heard sooner */
export const sentencesOf = (text: string) => text.split(/(?<=[।?!])\s+/);
