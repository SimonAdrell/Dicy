import gameHelper from '../gameHelper';
import {gameType} from '../gameType';
import {PlayerDto} from '@components/players/playerObject';
import {gameHelperType} from '../gameHelperType';

const makePlayer = (
  playerId: number,
  name: string,
  order?: number,
): PlayerDto => ({
  playerId,
  name,
  imageUrl: '',
  plusImage: false,
  currentScore: 0,
  order,
});

function setupHelper(players: PlayerDto[]): gameHelperType {
  const helper = gameHelper(undefined);
  helper.generateNewGame(gameType.maxiYatzy);
  helper.setPlayers(players);
  return helper;
}

const fivePlayers: PlayerDto[] = [
  makePlayer(0, 'P1', 0),
  makePlayer(1, 'P2', 1),
  makePlayer(2, 'P3', 2),
  makePlayer(3, 'P4', 3),
  makePlayer(4, 'P5', 4),
];

describe('gameHelper – multiple players', () => {
  it('generates unique order-independent PlayerScore arrays for each GameState row', () => {
    const helper = setupHelper(fivePlayers);
    const upper = helper.getGame().upper ?? [];

    expect(upper.length).toBeGreaterThan(1);
    for (let i = 0; i < upper.length - 1; i++) {
      expect(upper[i].PlayerScore).not.toBe(upper[i + 1].PlayerScore);
    }
  });

  it('assigns scores to the correct player when 5 players are in the game', () => {
    const helper = setupHelper(fivePlayers);
    const onesRow = (helper.getGame().upper ?? [])[0];

    const p3Score = onesRow.PlayerScore.find(ps => ps.player.playerId === 2);
    expect(p3Score).toBeDefined();
    if (!p3Score) {
      return;
    }

    helper
      .scoreHandler()
      .updatePlayerScore(onesRow.score, {...p3Score, score: 15});

    const updatedOnesRow = (helper.getGame().upper ?? [])[0];
    expect(
      updatedOnesRow.PlayerScore.find(ps => ps.player.playerId === 2)?.score,
    ).toBe(15);
    updatedOnesRow.PlayerScore.filter(ps => ps.player.playerId !== 2).forEach(
      ps => expect(ps.score).toBeUndefined(),
    );
  });

  it('each row has independent PlayerScore arrays so updating one row does not affect others', () => {
    const helper = setupHelper([
      makePlayer(0, 'P1', 0),
      makePlayer(1, 'P2', 1),
      makePlayer(2, 'P3', 2),
    ]);
    const onesRow = (helper.getGame().upper ?? [])[0];

    const p1InOnes = onesRow.PlayerScore.find(ps => ps.player.playerId === 0);
    if (!p1InOnes) {
      return;
    }
    helper
      .scoreHandler()
      .updatePlayerScore(onesRow.score, {...p1InOnes, score: 3});

    const p1InTwos = (helper.getGame().upper ?? [])[1].PlayerScore.find(
      ps => ps.player.playerId === 0,
    );
    expect(p1InTwos?.score).toBeUndefined();
  });

  describe('total score and bonus calculation', () => {
    const a = makePlayer(0, 'A', 0);
    const b = makePlayer(1, 'B', 1);

    const setUpper = (
      helper: gameHelperType,
      playerId: number,
      rowIndex: number,
      score: number,
    ) => {
      const row = (helper.getGame().upper ?? [])[rowIndex];
      const cell = row.PlayerScore.find(ps => ps.player.playerId === playerId);
      if (!cell) {
        throw new Error(`No cell for player ${playerId}`);
      }
      helper.scoreHandler().updatePlayerScore(row.score, {...cell, score});
    };
    const setMiddle = (
      helper: gameHelperType,
      playerId: number,
      rowIndex: number,
      score: number,
    ) => {
      const row = (helper.getGame().middle ?? [])[rowIndex];
      const cell = row.PlayerScore.find(ps => ps.player.playerId === playerId);
      if (!cell) {
        throw new Error(`No cell for player ${playerId}`);
      }
      helper.scoreHandler().updatePlayerScore(row.score, {...cell, score});
    };

    it('does not award the bonus when the upper total is below the limit', () => {
      const helper = setupHelper([a, b]);
      // Maxi yatzy bonus limit is 84. 6 + 12 = 18 -> well below.
      setUpper(helper, a.playerId, 0, 6);
      setUpper(helper, a.playerId, 1, 12);
      const playerA = helper
        .getGame()
        .players?.find(p => p.playerId === a.playerId);
      expect(playerA?.currentScore).toBe(18);
    });

    it('awards the bonus once the upper total reaches the limit', () => {
      const helper = setupHelper([a, b]);
      // Fill 6 upper rows at max for player A: 6+12+18+24+30+36 = 126 (>= 84).
      [6, 12, 18, 24, 30, 36].forEach((s, i) =>
        setUpper(helper, a.playerId, i, s),
      );
      const playerA = helper
        .getGame()
        .players?.find(p => p.playerId === a.playerId);
      // 126 + bonus 100 = 226.
      expect(playerA?.currentScore).toBe(226);
    });

    it('puts the Maxi Yatzy bonus limit at 84', () => {
      const helper = setupHelper([a, b]);
      const total = () =>
        helper.getGame().players?.find(p => p.playerId === a.playerId)
          ?.currentScore;

      // 5 + 24 + 30 + 24 = 83: one short.
      setUpper(helper, a.playerId, 0, 5);
      setUpper(helper, a.playerId, 3, 24);
      setUpper(helper, a.playerId, 4, 30);
      setUpper(helper, a.playerId, 5, 24);
      expect(total()).toBe(83);

      setUpper(helper, a.playerId, 0, 6);
      expect(total()).toBe(84 + 100);
    });

    it('keeps the 5-dice Yatzy bonus at 50 for 63', () => {
      const helper = gameHelper(undefined);
      helper.generateNewGame(gameType.yatzy);
      helper.setPlayers([a]);
      // 3 + 6 + 9 + 12 + 15 + 18 = 63.
      [3, 6, 9, 12, 15, 18].forEach((s, i) =>
        setUpper(helper, a.playerId, i, s),
      );

      expect(helper.getGame().players?.[0].currentScore).toBe(63 + 50);
    });

    it('only the player who reached the limit gets the bonus', () => {
      const helper = setupHelper([a, b]);
      [6, 12, 18, 24, 30, 36].forEach((s, i) =>
        setUpper(helper, a.playerId, i, s),
      );
      setUpper(helper, b.playerId, 0, 3);
      const playerB = helper
        .getGame()
        .players?.find(p => p.playerId === b.playerId);
      expect(playerB?.currentScore).toBe(3);
    });

    it('sums upper + middle + lower (and bonus) into currentScore', () => {
      const helper = setupHelper([a, b]);
      [6, 12, 18, 24, 30, 36].forEach((s, i) =>
        setUpper(helper, a.playerId, i, s),
      );
      setMiddle(helper, a.playerId, 0, 12); // pair = 12
      const playerA = helper
        .getGame()
        .players?.find(p => p.playerId === a.playerId);
      // 126 (upper) + 100 (bonus) + 12 (middle) = 238
      expect(playerA?.currentScore).toBe(238);
    });

    it("getPlayersUpperScore returns each player's upper total in player-iteration order", () => {
      const helper = setupHelper([a, b]);
      setUpper(helper, a.playerId, 0, 6);
      setUpper(helper, b.playerId, 1, 12);
      const totals = helper.scoreHandler().getPlayersUpperScore();
      const aTotal = totals.find(t => t.player.playerId === a.playerId);
      const bTotal = totals.find(t => t.player.playerId === b.playerId);
      expect(aTotal?.score).toBe(6);
      expect(bTotal?.score).toBe(12);
    });
  });

  describe('column ordering after score updates (regression: wrong-column bug)', () => {
    // Players added through the in-app "new player" flow have order === undefined,
    // because submitNewPlayer never assigns an order. This regression test guards
    // against updates re-ordering the PlayerScore array, which would cause the
    // entered score to render under a different player's column.
    const playerA: PlayerDto = makePlayer(0, 'A');
    const playerB: PlayerDto = makePlayer(1, 'B');

    it('preserves the per-column position of each player after updating player A', () => {
      const helper = setupHelper([playerA, playerB]);
      const onesRow = (helper.getGame().upper ?? [])[0];

      const aIndexBefore = onesRow.PlayerScore.findIndex(
        ps => ps.player.playerId === playerA.playerId,
      );
      const bIndexBefore = onesRow.PlayerScore.findIndex(
        ps => ps.player.playerId === playerB.playerId,
      );

      const aScoreCell = onesRow.PlayerScore[aIndexBefore];
      helper
        .scoreHandler()
        .updatePlayerScore(onesRow.score, {...aScoreCell, score: 3});

      const updatedOnesRow = (helper.getGame().upper ?? [])[0];
      const aIndexAfter = updatedOnesRow.PlayerScore.findIndex(
        ps => ps.player.playerId === playerA.playerId,
      );
      const bIndexAfter = updatedOnesRow.PlayerScore.findIndex(
        ps => ps.player.playerId === playerB.playerId,
      );

      expect(aIndexAfter).toBe(aIndexBefore);
      expect(bIndexAfter).toBe(bIndexBefore);
    });

    it('full two-player flow: scores stay attached to the player who received them', () => {
      const helper = setupHelper([playerA, playerB]);

      // Step 1: Player A gets a score in the ones row.
      const onesRow = (helper.getGame().upper ?? [])[0];
      const aOnesCell = onesRow.PlayerScore.find(
        ps => ps.player.playerId === playerA.playerId,
      );
      if (!aOnesCell) {
        throw new Error('A cell missing');
      }
      helper
        .scoreHandler()
        .updatePlayerScore(onesRow.score, {...aOnesCell, score: 5});

      // Player A receives the score, Player B does not.
      const onesAfterA = (helper.getGame().upper ?? [])[0];
      expect(
        onesAfterA.PlayerScore.find(
          ps => ps.player.playerId === playerA.playerId,
        )?.score,
      ).toBe(5);
      expect(
        onesAfterA.PlayerScore.find(
          ps => ps.player.playerId === playerB.playerId,
        )?.score,
      ).toBeUndefined();

      // Step 2: Player B gets a score in the twos row.
      const twosRow = (helper.getGame().upper ?? [])[1];
      const bTwosCell = twosRow.PlayerScore.find(
        ps => ps.player.playerId === playerB.playerId,
      );
      if (!bTwosCell) {
        throw new Error('B cell missing');
      }
      helper
        .scoreHandler()
        .updatePlayerScore(twosRow.score, {...bTwosCell, score: 6});

      const twosAfterB = (helper.getGame().upper ?? [])[1];
      expect(
        twosAfterB.PlayerScore.find(
          ps => ps.player.playerId === playerB.playerId,
        )?.score,
      ).toBe(6);
      expect(
        twosAfterB.PlayerScore.find(
          ps => ps.player.playerId === playerA.playerId,
        )?.score,
      ).toBeUndefined();

      // Player A's earlier score must still be intact in the ones row.
      const onesAfterAll = (helper.getGame().upper ?? [])[0];
      expect(
        onesAfterAll.PlayerScore.find(
          ps => ps.player.playerId === playerA.playerId,
        )?.score,
      ).toBe(5);
      expect(
        onesAfterAll.PlayerScore.find(
          ps => ps.player.playerId === playerB.playerId,
        )?.score,
      ).toBeUndefined();
    });
  });
});

describe('gameHelper – 5-dice Yatzy categories', () => {
  const setupYatzy = () => {
    const helper = gameHelper(undefined);
    helper.generateNewGame(gameType.yatzy);
    helper.setPlayers([makePlayer(0, 'P1', 0)]);
    return helper.getGame();
  };
  const topScoreOf = (
    rows: {score: {id: string; topScore: number}}[] | undefined,
    id: string,
  ) => rows?.find(r => r.score.id === id)?.score.topScore;

  it('has a full house and no full straight', () => {
    const names = setupYatzy().middle?.map(r => r.score.id) ?? [];

    expect(names).toContain('fullHouse');
    expect(names).not.toContain('flStraight');
    expect(names).toHaveLength(8);
  });

  it('uses the 5-dice maximums for chance and yatzy', () => {
    const game = setupYatzy();

    expect(topScoreOf(game.middle, 'chance')).toBe(30);
    expect(topScoreOf(game.lower, 'yatzy')).toBe(50);
  });

  it('keeps yatzy at 100 for Maxi Yatzy', () => {
    const game = setupHelper([makePlayer(0, 'P1', 0)]).getGame();

    expect(topScoreOf(game.lower, 'yatzy')).toBe(100);
  });
});

describe('gameHelper – upper section maximums', () => {
  const upperMaximums = (type: gameType) => {
    const helper = gameHelper(undefined);
    helper.generateNewGame(type);
    helper.setPlayers([makePlayer(0, 'A', 0)]);
    return (helper.getGame().upper ?? []).map(row => row.score.topScore);
  };

  it('allows five of each face in 5-dice Yatzy', () => {
    expect(upperMaximums(gameType.yatzy)).toEqual([5, 10, 15, 20, 25, 30]);
  });

  it('allows six of each face in Maxi Yatzy', () => {
    expect(upperMaximums(gameType.maxiYatzy)).toEqual([6, 12, 18, 24, 30, 36]);
  });
});

describe('gameHelper – updating a score', () => {
  it('returns a new game and leaves the one it was given untouched', () => {
    const original = setupHelper([makePlayer(0, 'A', 0)]).getGame();
    const originalUpper = original.upper;
    const originalPlayers = original.players;
    const onesRow = (original.upper ?? [])[0];

    const updated = gameHelper(original)
      .scoreHandler()
      .updatePlayerScore(onesRow.score, {
        ...onesRow.PlayerScore[0],
        score: 4,
      });

    expect(updated).not.toBe(original);
    expect(updated.upper?.[0].PlayerScore[0].score).toBe(4);
    expect(updated.players?.[0].currentScore).toBe(4);
    // The object that may be held in React state must not have changed.
    expect(original.upper).toBe(originalUpper);
    expect(original.players).toBe(originalPlayers);
    expect(original.upper?.[0].PlayerScore[0].score).toBeUndefined();
    expect(original.players?.[0].currentScore).toBe(0);
  });
});
