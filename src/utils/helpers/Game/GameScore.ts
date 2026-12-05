import {gameType} from './gameType';

export type CategoryId =
  | 'ones'
  | 'twos'
  | 'threes'
  | 'fours'
  | 'fives'
  | 'sixes'
  | 'pair'
  | 'twoPair'
  | 'threePair'
  | 'threeOfAKind'
  | 'fourOfAKind'
  | 'fiveOfAKind'
  | 'smStraight'
  | 'bgStraight'
  | 'flStraight'
  | 'fullHouse'
  | 'castle'
  | 'tower'
  | 'chance'
  | 'yatzy';

/**
 * A row on the score sheet. Rows are identified by `id`, never by their
 * translated name, so a sheet survives a change of language.
 */
export type GameScore = {
  id: CategoryId;
  topScore: number;
};

/** Translation key of a category's display name. */
/**
 * Translation key of a category. The six-of-a-kind row of Maxi Yatzy is
 * called "Maxi Yatzy" on the sheet, so pass the game type where it is known.
 */
export const categoryLabelKey = (id: CategoryId, type?: gameType) =>
  id === 'yatzy' && type === gameType.maxiYatzy
    ? ('yatzyScreen.yatzy.maxiYatzy' as const)
    : (`yatzyScreen.yatzy.${id}` as const);

export function middleCategoriesMaxiYatzy(): GameScore[] {
  return [
    {id: 'pair', topScore: 12},
    {id: 'twoPair', topScore: 22},
    {id: 'threePair', topScore: 30},
    {id: 'threeOfAKind', topScore: 18},
    {id: 'fourOfAKind', topScore: 24},
    {id: 'fiveOfAKind', topScore: 30},
    {id: 'smStraight', topScore: 15},
    {id: 'bgStraight', topScore: 20},
    {id: 'flStraight', topScore: 21},
    {id: 'fullHouse', topScore: 28},
    {id: 'castle', topScore: 33},
    {id: 'tower', topScore: 34},
    {id: 'chance', topScore: 36},
  ];
}

export function middleCategoriesYatzy(): GameScore[] {
  return [
    {id: 'pair', topScore: 12},
    {id: 'twoPair', topScore: 22},
    {id: 'threeOfAKind', topScore: 18},
    {id: 'fourOfAKind', topScore: 24},
    {id: 'smStraight', topScore: 15},
    {id: 'bgStraight', topScore: 20},
    {id: 'fullHouse', topScore: 28},
    {id: 'chance', topScore: 30},
  ];
}

export function lowerCategories(yatzyScore: number): GameScore[] {
  return [{id: 'yatzy', topScore: yatzyScore}];
}

export function upperCategories(diceCount: number): GameScore[] {
  // The most a face can score is every die showing it.
  return [
    {id: 'ones', topScore: diceCount},
    {id: 'twos', topScore: 2 * diceCount},
    {id: 'threes', topScore: 3 * diceCount},
    {id: 'fours', topScore: 4 * diceCount},
    {id: 'fives', topScore: 5 * diceCount},
    {id: 'sixes', topScore: 6 * diceCount},
  ];
}
