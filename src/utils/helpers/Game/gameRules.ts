import {
  GameScore,
  lowerCategories,
  middleCategoriesMaxiYatzy,
  middleCategoriesYatzy,
  upperCategories,
} from './GameScore';
import {gameType} from './gameType';

const isYatzy = (type: gameType) => type === gameType.yatzy;

export const diceCount = (type: gameType): number => (isYatzy(type) ? 5 : 6);

/** Upper-section total needed for the bonus: an average of three (Yatzy) or
 * four (Maxi Yatzy) of each face. */
export const bonusLimit = (type: gameType): number => (isYatzy(type) ? 63 : 84);

/** Highest possible upper-section total: every die shows the right face. */
export const maxUpperTotal = (type: gameType): number => diceCount(type) * 21;

/** Bonus awarded unless the player has set their own in the settings. */
export const defaultBonusScore = (type: gameType): number =>
  isYatzy(type) ? 50 : 100;

export type GameCategories = {
  upper: GameScore[];
  middle: GameScore[];
  lower: GameScore[];
};

export const categoriesFor = (type: gameType): GameCategories => ({
  upper: upperCategories(diceCount(type)),
  middle: isYatzy(type) ? middleCategoriesYatzy() : middleCategoriesMaxiYatzy(),
  lower: lowerCategories(isYatzy(type) ? 50 : 100),
});

export const categoryCount = (type: gameType): number => {
  const {upper, middle, lower} = categoriesFor(type);
  return upper.length + middle.length + lower.length;
};
