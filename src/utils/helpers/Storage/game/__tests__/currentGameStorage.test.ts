import {createMMKV} from 'react-native-mmkv';
import {PlayerDto} from '@components/players/playerObject';
import {Game} from '@helpers/Game/Game';
import gameHelper from '@helpers/Game/gameHelper';
import {GameState} from '@helpers/Game/GameState';
import {gameType} from '@helpers/Game/gameType';
import {
  clearCurrentGame,
  loadCurrentGame,
  saveCurrentGame,
} from '../currentGameStorage';

// On a device every default MMKV instance reads the same file; under Jest each
// one is its own in-memory store. Share one so the test can see what the
// module wrote, and plant data for it to read.
jest.mock('react-native-mmkv', () => {
  const actual = jest.requireActual('react-native-mmkv');
  const shared = actual.createMMKV();
  return {...actual, createMMKV: () => shared};
});

const picture = 'data:image/jpeg;base64,QUJD';

const makePlayer = (playerId: number, name: string): PlayerDto => ({
  playerId,
  name,
  imageUrl: picture,
  plusImage: false,
  currentScore: 0,
  order: playerId,
});

const alice = makePlayer(0, 'Alice');
const bob = makePlayer(1, 'Bob');

function gameInProgress(type = gameType.maxiYatzy) {
  const helper = gameHelper(undefined);
  helper.generateNewGame(type);
  helper.setPlayers([alice, bob]);
  const ones = (helper.getGame().upper ?? [])[0];
  helper
    .scoreHandler()
    .updatePlayerScore(ones.score, {...ones.PlayerScore[0], score: 4});
  const yatzy = (helper.getGame().lower ?? [])[0];
  helper.scoreHandler().updatePlayerScore(yatzy.score, {
    ...yatzy.PlayerScore[1],
    isRemoved: true,
  });
  return helper.getGame();
}

const rawStore = () => createMMKV();

// Everything a game holds, with each cell reduced to whose it is: the cells
// of an in-memory game can carry an older copy of the player's total.
const summary = (game: Game | undefined) => {
  const rows = (section: GameState[] | undefined) =>
    section?.map(row => ({
      score: row.score,
      cells: row.PlayerScore.map(cell => ({
        playerId: cell.player.playerId,
        score: cell.score,
        isRemoved: cell.isRemoved,
      })),
    }));
  return (
    game && {
      ...game,
      upper: rows(game.upper),
      middle: rows(game.middle),
      lower: rows(game.lower),
    }
  );
};

describe('currentGameStorage', () => {
  it('has nothing to load until a game is saved', () => {
    expect(loadCurrentGame([alice, bob])).toBeUndefined();
  });

  it.each([gameType.maxiYatzy, gameType.yatzy])(
    'gives back the %s game that was saved',
    type => {
      const game = gameInProgress(type);

      saveCurrentGame(game);

      expect(summary(loadCurrentGame([alice, bob]))).toEqual(summary(game));
    },
  );

  it('keeps scores, cross-outs and totals', () => {
    saveCurrentGame(gameInProgress());

    const loaded = loadCurrentGame([alice, bob]);

    expect(loaded?.upper?.[0].PlayerScore[0].score).toBe(4);
    expect(loaded?.lower?.[0].PlayerScore[1].isRemoved).toBe(true);
    expect(loaded?.players?.map(p => p.currentScore)).toEqual([4, 0]);
  });

  it('does not store pictures, and takes them from the saved players', () => {
    saveCurrentGame(gameInProgress());

    expect(rawStore().getString('currentGame')).not.toContain('base64');
    const loaded = loadCurrentGame([{...alice, imageUrl: 'new-picture'}, bob]);
    expect(loaded?.players?.map(p => p.imageUrl)).toEqual([
      'new-picture',
      picture,
    ]);
    // Every cell points at the same player object as the player list.
    expect(loaded?.upper?.[0].PlayerScore[0].player).toBe(loaded?.players?.[0]);
  });

  it('keeps a game that has no players yet', () => {
    const helper = gameHelper(undefined);
    const game = helper.generateNewGame(gameType.yatzy);

    saveCurrentGame(game);

    expect(loadCurrentGame([])).toEqual(game);
  });

  it('treats a damaged saved game as no game', () => {
    saveCurrentGame(gameInProgress());
    const stored = JSON.parse(rawStore().getString('currentGame') ?? '{}');
    const plant = (change: object) =>
      rawStore().set('currentGame', JSON.stringify({...stored, ...change}));

    plant({});
    expect(loadCurrentGame([])).toBeDefined();

    // A sheet without its upper section cannot be scored.
    plant({upper: undefined});
    expect(loadCurrentGame([])).toBeUndefined();

    plant({bonusScore: undefined});
    expect(loadCurrentGame([])).toBeUndefined();

    plant({bonusLimit: 'many'});
    expect(loadCurrentGame([])).toBeUndefined();

    plant({state: 'unknown'});
    expect(loadCurrentGame([])).toBeUndefined();
  });

  it('forgets the game when cleared or saved as undefined', () => {
    saveCurrentGame(gameInProgress());
    clearCurrentGame();
    expect(loadCurrentGame([alice, bob])).toBeUndefined();

    saveCurrentGame(gameInProgress());
    saveCurrentGame(undefined);
    expect(loadCurrentGame([alice, bob])).toBeUndefined();
  });

  it.each([
    ['unreadable data', '{not json'],
    ['another version', JSON.stringify({version: 99, gameType: 'yatzy'})],
    ['an unknown game type', JSON.stringify({version: 1, gameType: 'poker'})],
    ['something that is not a game', '42'],
  ])('treats %s as no game', (_case, raw) => {
    rawStore().set('currentGame', raw);

    expect(loadCurrentGame([alice, bob])).toBeUndefined();
  });
});
