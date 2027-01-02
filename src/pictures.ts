// What each maker sells. The pictures were made with code for this project. A small one is for lists.
import type {MakerId} from './data/makers';
import cups from './pictures/cups.webp';
import cupsSmall from './pictures/cups-s.webp';
import dupattas from './pictures/dupattas.webp';
import dupattasSmall from './pictures/dupattas-s.webp';
import garlands from './pictures/garlands.webp';
import garlandsSmall from './pictures/garlands-s.webp';
import incense from './pictures/incense.webp';
import incenseSmall from './pictures/incense-s.webp';
import mushrooms from './pictures/mushrooms.webp';
import mushroomsSmall from './pictures/mushrooms-s.webp';
import own from './pictures/own.webp';
import ownSmall from './pictures/own-s.webp';
import plates from './pictures/plates.webp';
import platesSmall from './pictures/plates-s.webp';

type Picture = {big: string; small: string};

export const pictures: Record<MakerId, Picture> = {
  cups: {big: cups, small: cupsSmall},
  plates: {big: plates, small: platesSmall},
  dupattas: {big: dupattas, small: dupattasSmall},
  garlands: {big: garlands, small: garlandsSmall},
  mushrooms: {big: mushrooms, small: mushroomsSmall},
  incense: {big: incense, small: incenseSmall},
};
/** A tied bundle, for what a visitor says. We can't know what it looks like. */
export const ownPicture: Picture = {big: own, small: ownSmall};
export const OWN_GROUND = '#9adfe8';
