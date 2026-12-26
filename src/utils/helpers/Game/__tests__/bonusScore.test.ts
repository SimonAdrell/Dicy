import gameHelper from '../gameHelper';
import {gameType} from '../gameType';
import {
  bonusLimitKey,
  bonusScoreKey,
  bonusScoreStorage,
} from '@helpers/Storage/bonus/bonusScoreStorage';

describe('bonus score of a new game', () => {
  it('uses the rule default until the player sets their own', () => {
    expect(gameHelper(undefined).generateNewGame(gameType.yatzy)).toMatchObject(
      {bonusScore: 50, bonusLimit: 63},
    );
    expect(
      gameHelper(undefined).generateNewGame(gameType.maxiYatzy),
    ).toMatchObject({bonusScore: 100, bonusLimit: 84});
  });

  it('prefers the bonus saved in the settings', () => {
    bonusScoreStorage(bonusScoreKey(gameType.maxiYatzy)).save(30);

    expect(
      gameHelper(undefined).generateNewGame(gameType.maxiYatzy),
    ).toMatchObject({bonusScore: 30, bonusLimit: 84});
    expect(gameHelper(undefined).generateNewGame(gameType.yatzy)).toMatchObject(
      {bonusScore: 50, bonusLimit: 63},
    );
  });

  it('prefers the bonus limit saved in the settings', () => {
    bonusScoreStorage(bonusLimitKey(gameType.yatzy)).save(70);

    expect(gameHelper(undefined).generateNewGame(gameType.yatzy)).toMatchObject(
      {bonusLimit: 70},
    );
    expect(
      gameHelper(undefined).generateNewGame(gameType.maxiYatzy),
    ).toMatchObject({bonusLimit: 84});
  });
});
