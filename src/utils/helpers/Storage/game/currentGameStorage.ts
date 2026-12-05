import {createMMKV} from 'react-native-mmkv';
import {PlayerDto} from '@components/players/playerObject';
import {Game} from '@helpers/Game/Game';
import {CategoryId, GameScore} from '@helpers/Game/GameScore';
import {categoriesFor} from '@helpers/Game/gameRules';
import {GameState} from '@helpers/Game/GameState';
import {gameType} from '@helpers/Game/gameType';
import {state} from '@helpers/Game/state';

const storage = createMMKV();
const KEY = 'currentGame';
const VERSION = 1;

// The stored form is deliberately smaller than the in-memory game: cells
// refer to players by id and pictures are left out (they can be large and
// already live with the saved players).
type StoredPlayer = Omit<PlayerDto, 'imageUrl'>;
type StoredCell = {playerId: number; score?: number; isRemoved?: boolean};
type StoredRow = {id: CategoryId; cells: StoredCell[]};
type StoredGame = {
  version: number;
  gameType: gameType;
  state: state;
  bonusScore: number;
  bonusLimit: number;
  players?: StoredPlayer[];
  upper?: StoredRow[];
  middle?: StoredRow[];
  lower?: StoredRow[];
};

const toStoredRows = (rows: GameState[] | undefined): StoredRow[] | undefined =>
  rows?.map(row => ({
    id: row.score.id,
    cells: row.PlayerScore.map(cell => ({
      playerId: cell.player.playerId,
      score: cell.score,
      isRemoved: cell.isRemoved,
    })),
  }));

const toStored = (game: Game): StoredGame => ({
  version: VERSION,
  gameType: game.gameType,
  state: game.state,
  bonusScore: game.bonusScore,
  bonusLimit: game.bonusLimit,
  players: game.players?.map(({imageUrl: _imageUrl, ...player}) => player),
  upper: toStoredRows(game.upper),
  middle: toStoredRows(game.middle),
  lower: toStoredRows(game.lower),
});

const validScore = (score: unknown): number | undefined =>
  typeof score === 'number' && Number.isFinite(score) ? score : undefined;

// Rows are rebuilt from the rules and the saved cells laid over them, so a
// saved game always has exactly the rows its game type has.
const fromStoredRows = (
  categories: GameScore[],
  rows: StoredRow[] | undefined,
  players: PlayerDto[],
): GameState[] | undefined => {
  if (!Array.isArray(rows)) {
    return undefined;
  }
  return categories.map(score => {
    const cells = rows.find(row => row.id === score.id)?.cells ?? [];
    return {
      score,
      PlayerScore: players.map(player => {
        const cell = cells.find(c => c.playerId === player.playerId);
        return {
          player,
          isRemoved: cell?.isRemoved === true,
          score: validScore(cell?.score),
        };
      }),
    };
  });
};

const fromStored = (
  saved: StoredGame,
  savedPlayers: PlayerDto[],
): Game | undefined => {
  if (
    saved?.version !== VERSION ||
    !Object.values(gameType).includes(saved.gameType) ||
    !Object.values(state).includes(saved.state) ||
    validScore(saved.bonusScore) === undefined ||
    validScore(saved.bonusLimit) === undefined
  ) {
    return undefined;
  }
  // The three sections are written together, so a sheet with only some of
  // them is damaged.
  const sections = [saved.upper, saved.middle, saved.lower].filter(
    Array.isArray,
  ).length;
  if (sections !== 0 && sections !== 3) {
    return undefined;
  }
  const players = Array.isArray(saved.players)
    ? saved.players.map(player => ({
        ...player,
        imageUrl:
          savedPlayers.find(p => p.playerId === player.playerId)?.imageUrl ??
          '',
      }))
    : undefined;
  const categories = categoriesFor(saved.gameType);
  const sheetPlayers = players ?? [];
  return {
    gameType: saved.gameType,
    state: saved.state,
    bonusScore: saved.bonusScore,
    bonusLimit: saved.bonusLimit,
    players,
    upper: fromStoredRows(categories.upper, saved.upper, sheetPlayers),
    middle: fromStoredRows(categories.middle, saved.middle, sheetPlayers),
    lower: fromStoredRows(categories.lower, saved.lower, sheetPlayers),
  };
};

/** Saves the game in progress, or forgets it when there is none. */
export const saveCurrentGame = (game: Game | undefined) => {
  if (game === undefined) {
    storage.remove(KEY);
    return;
  }
  storage.set(KEY, JSON.stringify(toStored(game)));
};

/**
 * Returns the game that was in progress when the app last ran, if any.
 * `savedPlayers` supplies the player pictures. Anything unreadable is
 * treated as "no game" rather than an error.
 */
export const loadCurrentGame = (
  savedPlayers: PlayerDto[],
): Game | undefined => {
  try {
    const raw = storage.getString(KEY);
    return raw === undefined
      ? undefined
      : fromStored(JSON.parse(raw), savedPlayers);
  } catch {
    return undefined;
  }
};

export const clearCurrentGame = () => {
  storage.remove(KEY);
};
