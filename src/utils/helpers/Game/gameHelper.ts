import {PlayerDto} from '@components/players/playerObject';
import {sortPlayersByOrder} from '../Player/PlayerHelper';
import {Game} from './Game';
import {gameHelperType} from './gameHelperType';
import {GameScore} from './GameScore';
import {bonusLimit, categoriesFor, defaultBonusScore} from './gameRules';
import {GameState} from './GameState';
import {gameType} from './gameType';
import {PlayerScore} from './PlayerScore';
import {playerTotalScore} from './playerTotalScore';
import {scoreHandler} from './scoreHandler';
import {state} from './state';
import {
  bonusLimitKey,
  bonusScoreKey,
  bonusScoreStorage,
} from '@helpers/Storage/bonus/bonusScoreStorage';

const getBonusScore = (typeOfGame: gameType): number => {
  const stored = bonusScoreStorage(bonusScoreKey(typeOfGame)).get();
  return stored ?? defaultBonusScore(typeOfGame);
};

/** Points needed for the bonus: the settings' value, else the rule. */
export const getBonusLimit = (typeOfGame: gameType): number => {
  const stored = bonusScoreStorage(bonusLimitKey(typeOfGame)).get();
  return stored ?? bonusLimit(typeOfGame);
};

/** True once any cell has a score or is crossed out. */
export const hasAnyScore = (game: Game | undefined): boolean =>
  [
    ...(game?.upper ?? []),
    ...(game?.middle ?? []),
    ...(game?.lower ?? []),
  ].some(row =>
    row.PlayerScore.some(ps => ps.isRemoved || ps.score !== undefined),
  );

/** True once every cell has a score or is crossed out. */
export const isSheetComplete = (game: Game | undefined): boolean => {
  const rows = [
    ...(game?.upper ?? []),
    ...(game?.middle ?? []),
    ...(game?.lower ?? []),
  ];
  return (
    rows.length > 0 &&
    rows.every(
      row =>
        row.PlayerScore.length > 0 &&
        row.PlayerScore.every(ps => ps.isRemoved || ps.score !== undefined),
    )
  );
};

const generateGameState = (
  names: Array<GameScore>,
  players: Array<PlayerDto>,
): Array<GameState> => {
  const playerScores: Array<PlayerScore> = [];
  [...players].sort(sortPlayersByOrder).forEach(element => {
    playerScores.push({
      player: element,
      isRemoved: false,
      score: undefined,
    });
  });

  const gameStates: Array<GameState> = [];
  names.forEach(element => {
    gameStates.push({score: element, PlayerScore: [...playerScores]});
  });

  return gameStates;
};

// Lays the scores of an earlier sheet over a new one, for the players that
// are on both, so changing who plays does not wipe what is already entered.
const carryOverScores = (
  rows: GameState[],
  previous: GameState[] | undefined,
): GameState[] =>
  rows.map(row => {
    const before = previous?.find(r => r.score.id === row.score.id);
    if (!before) {
      return row;
    }
    return {
      score: row.score,
      PlayerScore: row.PlayerScore.map(cell => {
        const kept = before.PlayerScore.find(
          c => c.player.playerId === cell.player.playerId,
        );
        return kept
          ? {...cell, isRemoved: kept.isRemoved, score: kept.score}
          : cell;
      }),
    };
  });

/** True once the player has a score or a crossed-out cell on the sheet. */
export const playerHasScore = (
  game: Game | undefined,
  playerId: number,
): boolean =>
  [
    ...(game?.upper ?? []),
    ...(game?.middle ?? []),
    ...(game?.lower ?? []),
  ].some(row =>
    row.PlayerScore.some(
      ps =>
        ps.player.playerId === playerId &&
        (ps.isRemoved || ps.score !== undefined),
    ),
  );

const sumPlayerScores = (
  rows: GameState[] | undefined,
  playerId: number,
): number =>
  (rows ?? []).reduce(
    (total, row) =>
      total +
      row.PlayerScore.filter(
        e => e.player.playerId === playerId && !e.isRemoved,
      ).reduce((sum, current) => sum + (current.score ?? 0), 0),
    0,
  );

// Recomputes every player's total. Players are replaced, not mutated, so a
// game object that is already in React state is left untouched.
const updatePlayersScore = (
  savedGame: Game,
  gameState: GameState[] | undefined,
  upperGameState: GameState[] | undefined,
) => {
  savedGame.players = savedGame.players?.map(player => {
    let totalScore = sumPlayerScores(gameState, player.playerId);
    if (upperGameState) {
      const upperTotalScore = sumPlayerScores(upperGameState, player.playerId);
      totalScore +=
        upperTotalScore +
        (upperTotalScore >= savedGame.bonusLimit ? savedGame.bonusScore : 0);
    }
    return {...player, currentScore: totalScore};
  });
};

const updatePlayerScore = (
  savedGame: Game,
  scoreToBeUpdated: GameScore,
  newPlayerScore: PlayerScore,
) => {
  if (savedGame.upper?.some(g => g.score.id === scoreToBeUpdated.id)) {
    savedGame.upper = updateGameState(
      savedGame.upper,
      scoreToBeUpdated,
      newPlayerScore,
    );
    return savedGame;
  }
  if (savedGame.middle?.some(g => g.score.id === scoreToBeUpdated.id)) {
    savedGame.middle = updateGameState(
      savedGame.middle,
      scoreToBeUpdated,
      newPlayerScore,
    );
    return savedGame;
  }

  if (savedGame.lower?.some(g => g.score.id === scoreToBeUpdated.id)) {
    savedGame.lower = updateGameState(
      savedGame.lower,
      scoreToBeUpdated,
      newPlayerScore,
    );
    return savedGame;
  }
};

const updateGameState = (
  gameState: Array<GameState>,
  scoreToBeUpdated: GameScore,
  newPlayerScore: PlayerScore,
): GameState[] => {
  const newGameState: GameState[] = [];
  gameState.forEach(element => {
    if (element.score.id !== scoreToBeUpdated.id) {
      newGameState.push(element);
      return;
    }
    const matchesPlayerId = (playerScore: PlayerScore) =>
      playerScore.player.playerId === newPlayerScore.player.playerId;
    if (!element.PlayerScore.some(matchesPlayerId)) {
      newGameState.push(element);
      return;
    }
    // Replace the matching player's score in place so the column order
    // (and therefore which player each rendered cell belongs to) is preserved.
    const playerScores = element.PlayerScore.map(ps =>
      matchesPlayerId(ps) ? newPlayerScore : ps,
    );
    newGameState.push({score: element.score, PlayerScore: playerScores});
  });
  return newGameState;
};

const computePlayersUpperScore = (savedGame: Game): Array<playerTotalScore> => {
  if (savedGame.upper === undefined) {
    throw new Error('Game not set up correctly');
  }
  return (savedGame.players ?? []).map(player => ({
    player,
    score: sumPlayerScores(savedGame.upper, player.playerId),
  }));
};

const gameHelper = (game: Game | undefined): gameHelperType => {
  let savedGame: Game;
  if (game) {
    savedGame = game;
  }
  return {
    generateNewGame(typeOfGame: gameType) {
      savedGame = {
        gameType: typeOfGame,
        state: state.created,
        bonusScore: getBonusScore(typeOfGame),
        bonusLimit: getBonusLimit(typeOfGame),
      };
      return savedGame;
    },
    setPlayers(players: PlayerDto[]) {
      const categories = categoriesFor(savedGame.gameType);
      const upper = carryOverScores(
        generateGameState(categories.upper, players),
        savedGame.upper,
      );
      const middle = carryOverScores(
        generateGameState(categories.middle, players),
        savedGame.middle,
      );
      const lower = carryOverScores(
        generateGameState(categories.lower, players),
        savedGame.lower,
      );
      savedGame.upper = upper;
      savedGame.middle = middle;
      savedGame.lower = lower;
      savedGame.players = players;
      savedGame.state = state.readyForGame;
      updatePlayersScore(savedGame, [...middle, ...lower], upper);
    },
    getPlayers(): PlayerDto[] | undefined {
      return savedGame.players;
    },
    getGame: () => {
      return savedGame;
    },
    scoreHandler: (): scoreHandler => {
      return {
        updatePlayerScore: (
          scoreToBeUpdated: GameScore,
          newPlayerScore: PlayerScore,
        ) => {
          // Work on a copy: the game passed in may be the object held in
          // React state, which must not change underneath its consumers.
          savedGame = {...savedGame};
          if (savedGame.middle === undefined) {
            throw new Error('Game not set up correctly');
          }
          if (savedGame.lower === undefined) {
            throw new Error('Game not set up correctly');
          }
          if (savedGame.upper === undefined) {
            throw new Error('Game not set up correctly');
          }

          updatePlayerScore(savedGame, scoreToBeUpdated, newPlayerScore);
          const scores: GameState[] = [...savedGame.middle, ...savedGame.lower];
          updatePlayersScore(savedGame, scores, savedGame.upper);
          return savedGame;
        },
        getPlayersUpperScore: () => computePlayersUpperScore(savedGame),
      };
    },
  };
};

export default gameHelper;
