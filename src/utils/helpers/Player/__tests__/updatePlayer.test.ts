import {PlayerDto} from '@components/players/playerObject';
import {Game} from '@helpers/Game/Game';
import gameHelper, {hasAnyScore} from '@helpers/Game/gameHelper';
import {gameType} from '@helpers/Game/gameType';
import {
  newGameFor,
  updatePlayer,
  withGamePlayers,
  withUpdatedPlayer,
} from '../PlayerHelper';

let mockStoredPlayers: PlayerDto[] = [];

jest.mock('@helpers/Storage/player/playerHandler', () => ({
  __esModule: true,
  default: () => ({
    getPlayers: () => mockStoredPlayers,
    savePlayers: (p: PlayerDto[]) => {
      mockStoredPlayers = p;
    },
    setListener: () => ({remove: () => {}}),
  }),
}));

const makePlayer = (playerId: number, name: string): PlayerDto => ({
  playerId,
  name,
  imageUrl: `${name}.jpg`,
  plusImage: false,
  currentScore: 0,
  order: playerId,
});

const alice = makePlayer(0, 'Alice');
const bob = makePlayer(1, 'Bob');

/** A two-player game where Alice has four points on "ones". */
function gameWithScore(): Game {
  const helper = gameHelper(withGamePlayers(undefined, [alice, bob]));
  const ones = (helper.getGame().upper ?? [])[0];
  helper
    .scoreHandler()
    .updatePlayerScore(ones.score, {...ones.PlayerScore[0], score: 4});
  return helper.getGame();
}

const cellPlayers = (game: Game | undefined) =>
  [...(game?.upper ?? []), ...(game?.middle ?? []), ...(game?.lower ?? [])]
    .flatMap(row => row.PlayerScore)
    .map(cell => cell.player);

describe('withUpdatedPlayer', () => {
  it('renames the player in the list and in every cell', () => {
    const game = withUpdatedPlayer(gameWithScore(), {
      playerId: 0,
      name: 'Alicia',
      imageUrl: 'new.jpg',
    });

    expect(game?.players?.map(p => p.name)).toEqual(['Alicia', 'Bob']);
    expect(game?.players?.[0].imageUrl).toBe('new.jpg');
    const inCells = cellPlayers(game).filter(p => p.playerId === 0);
    expect(inCells.length).toBeGreaterThan(0);
    expect(inCells.every(p => p.name === 'Alicia')).toBe(true);
    expect(inCells.every(p => p.imageUrl === 'new.jpg')).toBe(true);
  });

  it('keeps scores, totals and order', () => {
    const before = gameWithScore();
    const game = withUpdatedPlayer(before, {
      playerId: 0,
      name: 'Alicia',
      imageUrl: '',
    });

    expect(game?.players?.map(p => p.currentScore)).toEqual([4, 0]);
    expect(game?.players?.map(p => p.order)).toEqual([0, 1]);
    expect((game?.upper ?? [])[0].PlayerScore[0].score).toBe(4);
    expect(cellPlayers(game).filter(p => p.playerId === 1)).toEqual(
      cellPlayers(before).filter(p => p.playerId === 1),
    );
  });

  it('does not change the game it was given', () => {
    const before = gameWithScore();
    const snapshot = JSON.stringify(before);

    withUpdatedPlayer(before, {playerId: 0, name: 'Alicia', imageUrl: ''});

    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it('leaves the game alone when the player is not in it', () => {
    const before = gameWithScore();

    expect(
      withUpdatedPlayer(before, {playerId: 7, name: 'Zed', imageUrl: ''}),
    ).toBe(before);
    expect(
      withUpdatedPlayer(undefined, {playerId: 0, name: 'A', imageUrl: ''}),
    ).toBeUndefined();
  });
});

describe('updatePlayer', () => {
  beforeEach(() => {
    mockStoredPlayers = [alice, bob];
  });

  it('saves the change for the stored player and the current game', () => {
    let game: Game | undefined = gameWithScore();
    const setGame = (g: any) => (game = typeof g === 'function' ? g(game) : g);

    updatePlayer({playerId: 1, name: 'Robert', imageUrl: ''}, game, setGame);

    expect(mockStoredPlayers.map(p => p.name)).toEqual(['Alice', 'Robert']);
    expect(mockStoredPlayers[1].imageUrl).toBe('');
    expect(mockStoredPlayers[0]).toEqual(alice);
    expect(game?.players?.map(p => p.name)).toEqual(['Alice', 'Robert']);
  });

  it('saves a player who is not in the game without creating one', () => {
    let game: Game | undefined;
    const setGame = (g: any) => (game = typeof g === 'function' ? g(game) : g);

    updatePlayer({playerId: 0, name: 'Alicia', imageUrl: ''}, game, setGame);

    expect(mockStoredPlayers[0].name).toBe('Alicia');
    expect(game).toBeUndefined();
  });
});

describe('newGameFor', () => {
  it('gives the same players, in order, an empty sheet of that game', () => {
    const game = newGameFor(gameType.yatzy, gameWithScore().players);

    expect(game.gameType).toBe(gameType.yatzy);
    expect(game.players?.map(p => p.name)).toEqual(['Alice', 'Bob']);
    expect(game.players?.map(p => p.currentScore)).toEqual([0, 0]);
    expect(hasAnyScore(game)).toBe(false);
    expect((game.upper ?? [])[0].PlayerScore).toHaveLength(2);
  });

  it('starts without players when there are none to carry over', () => {
    expect(newGameFor(gameType.maxiYatzy, undefined).players ?? []).toEqual([]);
    expect(newGameFor(gameType.maxiYatzy, []).players ?? []).toEqual([]);
  });
});
