// The drawing for "How it works": her voice stands as sound bars, then comes the bridge, then the buyer's side.
// Everything here depends only on the size of the screen.
import {clamp, loudness, mix} from './motion';

export type Bridge = {
  width: number;
  height: number;
  /** How far the page moves sideways */
  travel: number;
  /** The middle of each of the three stops */
  stops: [number, number, number];
  /** How wide the words at a stop can be */
  wide: number;
  /** The top of the ground every 4px, which the microphone rolls over */
  ground: number[];
  /** How far the microphone turns on its way, in degrees. Whole turns, so it stands upright at each stop. */
  turns: number;
  river: {x: number; y: number; width: number; height: number};
  thick: {bar: number; tower: number; deck: number};
  paths: Record<'ripples' | 'hangers' | 'cable' | 'towers' | 'deck' | 'bars' | 'sides', string>;
};

export const MIC_SIZE = 80;
/** One whole turn of the microphone on the ground */
const TURN = Math.PI * MIC_SIZE;

export function layBridge(screenWidth: number, height: number, note: string): Bridge {
  const isSmall = screenWidth <= 820;
  const step = screenWidth * (isSmall ? 1.06 : 0.92);
  const width = Math.round(screenWidth + step * 2);
  const ground = Math.round(height * 0.78);
  const stops: Bridge['stops'] = [screenWidth / 2, screenWidth / 2 + step, screenWidth / 2 + step * 2];
  const start = stops[1] - step * (isSmall ? 0.46 : 0.4);
  const end = stops[1] + step * (isSmall ? 0.46 : 0.4);

  // Her voice
  const thick = isSmall ? {bar: 11, tower: 12, deck: 10} : {bar: 17, tower: 18, deck: 14};
  const gap = isSmall ? 20 : 30;
  const highest = height * (isSmall ? 0.12 : 0.13);
  const loud = loudness(note);
  const barHeight = (i: number) =>
    highest * (0.16 + 0.84 * loud(i * 97 + 40) * (0.72 + 0.28 * Math.sin(i * 1.7))) * clamp((start - i * gap - 10) / 220, 0.1);
  const lastBar = Math.floor((start - gap) / gap);
  let bars = '';
  for (let i = 0; i <= lastBar; i++) bars += `M${i * gap + gap / 2} ${ground + 4}V${(ground - barHeight(i)).toFixed(1)}`;

  // The bridge: two towers with a cable, as in the logo
  const reach = (end - start) * 0.27;
  const [left, right] = [stops[1] - reach, stops[1] + reach];
  const top = ground - height * (isSmall ? 0.2 : 0.235);
  const dip = 2 * (ground - 26) - top;
  const side = mix(ground, top, 0.2);
  const cable = `M${start} ${ground}Q${mix(start, left, 0.62)} ${side} ${left} ${top}Q${stops[1]} ${dip} ${right} ${top}Q${mix(end, right, 0.62)} ${side} ${end} ${ground}`;
  const count = isSmall ? 7 : 13;
  let hangers = '';
  for (let i = 1; i < count; i++) {
    const part = i / count;
    const y = (1 - part) ** 2 * top + 2 * part * (1 - part) * dip + part ** 2 * top;
    hangers += `M${mix(left, right, part).toFixed(1)} ${y.toFixed(1)}V${ground}`;
  }

  const water = ground + (height - ground) * 0.46;
  let ripples = '';
  [0.32, 0.62].forEach((depth, row) => {
    for (let x = start + 20 + row * 46; x < end - 60; x += 118) ripples += `M${x} ${mix(water, height, depth)}q14 -9 28 0t28 0`;
  });

  // The microphone rolls over the tops of the sound bars, not into every dip
  const topAt = (x: number) => {
    if (x >= start - gap / 2) return ground;
    const bar = clamp(Math.round((x - gap / 2) / gap), 0, lastBar);
    return ground - barHeight(bar) - thick.bar / 2;
  };
  const line = Array.from({length: Math.floor(width / 4) + 1}, (_, i) => topAt(i * 4));
  const near = (values: number[], i: number) => values.slice(Math.max(0, i - 10), i + 11);
  const tops = line.map((_, i) => Math.min(...near(line, i)));
  const smooth = tops.map((_, i) => near(tops, i).reduce((sum, y) => sum + y, 0) / near(tops, i).length);

  return {
    width,
    height,
    travel: width - screenWidth,
    stops,
    wide: isSmall ? screenWidth - 32 : Math.min(screenWidth * 0.72, 1080),
    ground: smooth,
    turns: Math.round(step / TURN) * 720,
    river: {x: start - 40, y: water, width: end - start + 80, height: height - water + 2},
    thick,
    paths: {
      ripples,
      hangers,
      cable,
      towers: `M${left} ${top - 8}V${water + 14}M${right} ${top - 8}V${water + 14}`,
      deck: `M${start - 6} ${ground + 5}H${end + 6}`,
      bars,
      sides: `M0 ${height + 2}V${ground}H${start}L${start - 34} ${height + 2}ZM${end + 34} ${height + 2}L${end} ${ground}H${width}V${height + 2}Z`,
    },
  };
}

/** Slower at the three stops, faster between them */
export const pace = (part: number) => part - (Math.sin(4 * Math.PI * part) / (4 * Math.PI)) * 0.72;
