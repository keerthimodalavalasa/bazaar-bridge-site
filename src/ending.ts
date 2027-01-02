import {words, type Line} from './data/words.ts';
import {dealAt, type Moment} from './flow.ts';
import type {Deal} from './logic/deal.ts';

/** How the story ended, and the deal if there is money to show for it */
export function endOf(moment: Moment, before?: Moment): {line: Line; deal?: Deal} {
  const {ready, agreed, refused, joined} = words.done;
  const deal = dealAt(moment);
  const earlier = before && dealAt(before);
  if (before?.step === 'group' && before.answer === 'yes' && earlier?.group) return {line: joined(earlier.group)};
  if (before?.step !== 'counter' || !deal) return {line: ready, deal};
  if (before.answer === 'no') return {line: refused(earlier?.counter?.atAsked.status === 'loss')};
  return {line: agreed(deal.details.price), deal};
}
