import playerDtoStorage from '../player/playerStorage';
import {loadCurrentGame} from '../game/currentGameStorage';

describe('storage with nothing saved', () => {
  it('returns an empty array of players', () => {
    expect(playerDtoStorage('emptyStorage.players').get()).toEqual([]);
  });

  it('has no game in progress', () => {
    expect(loadCurrentGame([])).toBeUndefined();
  });
});
