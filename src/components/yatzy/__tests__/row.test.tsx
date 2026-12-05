import {fireEvent, render} from '@testing-library/react-native';
import Row from '../row';
import gameHelper from '@helpers/Game/gameHelper';
import {gameType} from '@helpers/Game/gameType';
import {PlayerDto} from '@components/players/playerObject';
import {GameState} from '@helpers/Game/GameState';
import {GameScore} from '@helpers/Game/GameScore';
import {PlayerScore} from '@helpers/Game/PlayerScore';

const mockTranslate = jest.fn((str: string, _options?: object) => str);
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: mockTranslate,
    i18n: {changeLanguage: () => new Promise(() => {})},
  }),
}));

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

function setupOnesRow(players: PlayerDto[]): GameState {
  const helper = gameHelper(undefined);
  helper.generateNewGame(gameType.maxiYatzy);
  helper.setPlayers(players);
  return (helper.getGame().upper ?? [])[0];
}

describe('Row component – column to player mapping', () => {
  it('passes the correct PlayerScore to onPress for each column when players have order: undefined', async () => {
    const playerA = makePlayer(0, 'A');
    const playerB = makePlayer(1, 'B');
    const onesRow = setupOnesRow([playerA, playerB]);

    const onPress = jest.fn();
    const {getAllByTestId} = await render(
      <Row
        GameState={onesRow}
        backgroundColor=""
        doneCellStyle={{}}
        removedCellStyle={{}}
        onPress={onPress}
      />,
    );

    // The Row renders one score cell per player column.
    const cells = getAllByTestId('scoreCell');
    expect(cells).toHaveLength(2);

    await fireEvent.press(cells[0]);
    expect(onPress).toHaveBeenLastCalledWith(
      expect.objectContaining({
        player: expect.objectContaining({playerId: playerA.playerId}),
      }),
      onesRow.score,
    );

    await fireEvent.press(cells[1]);
    expect(onPress).toHaveBeenLastCalledWith(
      expect.objectContaining({
        player: expect.objectContaining({playerId: playerB.playerId}),
      }),
      onesRow.score,
    );
  });

  it('keeps each cell bound to its player after the GameState is replaced with an updated one', async () => {
    const playerA = makePlayer(0, 'A');
    const playerB = makePlayer(1, 'B');
    const helper = gameHelper(undefined);
    helper.generateNewGame(gameType.maxiYatzy);
    helper.setPlayers([playerA, playerB]);

    const before = (helper.getGame().upper ?? [])[0];
    const aCell = before.PlayerScore.find(
      ps => ps.player.playerId === playerA.playerId,
    );
    if (!aCell) {
      throw new Error('A cell missing');
    }
    helper.scoreHandler().updatePlayerScore(before.score, {...aCell, score: 5});
    const after = (helper.getGame().upper ?? [])[0];

    const onPress = jest.fn();
    const {getAllByTestId} = await render(
      <Row
        GameState={after}
        backgroundColor=""
        doneCellStyle={{}}
        removedCellStyle={{}}
        onPress={onPress}
      />,
    );

    const cells = getAllByTestId('scoreCell');

    // Column 0 must still belong to player A (now with the score).
    await fireEvent.press(cells[0]);
    expect(onPress).toHaveBeenLastCalledWith(
      expect.objectContaining({
        player: expect.objectContaining({playerId: playerA.playerId}),
        score: 5,
      }),
      after.score,
    );

    // Column 1 must still belong to player B (unscored).
    await fireEvent.press(cells[1]);
    const lastCall: [PlayerScore, GameScore] =
      onPress.mock.calls[onPress.mock.calls.length - 1];
    expect(lastCall[0].player.playerId).toBe(playerB.playerId);
    expect(lastCall[0].score).toBeUndefined();
  });
});

describe('Row component – accessibility', () => {
  it('describes each cell by player, category and value', async () => {
    const helper = gameHelper(undefined);
    helper.generateNewGame(gameType.maxiYatzy);
    helper.setPlayers([makePlayer(0, 'A', 0), makePlayer(1, 'B', 1)]);
    const ones = (helper.getGame().upper ?? [])[0];
    helper
      .scoreHandler()
      .updatePlayerScore(ones.score, {...ones.PlayerScore[0], score: 4});
    helper.scoreHandler().updatePlayerScore(ones.score, {
      ...ones.PlayerScore[1],
      isRemoved: true,
    });

    const {getAllByTestId} = await render(
      <Row
        GameState={(helper.getGame().upper ?? [])[0]}
        backgroundColor=""
        doneCellStyle={{}}
        removedCellStyle={{}}
        onPress={() => {}}
      />,
    );

    // The mocked translator returns the key, so check what it was given.
    const cells = getAllByTestId('scoreCell');
    expect(cells.map(cell => cell.props.accessibilityRole)).toEqual([
      'button',
      'button',
    ]);
    expect(mockTranslate).toHaveBeenCalledWith('yatzyScreen.cellLabel', {
      player: 'A',
      category: 'yatzyScreen.yatzy.ones',
      value: '4',
    });
    expect(mockTranslate).toHaveBeenCalledWith('yatzyScreen.cellLabel', {
      player: 'B',
      category: 'yatzyScreen.yatzy.ones',
      value: 'yatzyScreen.cellCrossedOut',
    });
  });
});

describe('Row component – category name', () => {
  const yatzyRow = (type: gameType): GameState => {
    const helper = gameHelper(undefined);
    helper.generateNewGame(type);
    helper.setPlayers([makePlayer(0, 'A', 0)]);
    return (helper.getGame().lower ?? [])[0];
  };

  it.each([
    [gameType.maxiYatzy, 'yatzyScreen.yatzy.maxiYatzy'],
    [gameType.yatzy, 'yatzyScreen.yatzy.yatzy'],
    [undefined, 'yatzyScreen.yatzy.yatzy'],
  ])('names the yatzy row for game type %s', async (type, label) => {
    const {getByText} = await render(
      <Row
        GameState={yatzyRow(type ?? gameType.yatzy)}
        gameType={type}
        backgroundColor=""
        doneCellStyle={{}}
        removedCellStyle={{}}
        onPress={() => {}}
      />,
    );

    expect(getByText(label)).toBeTruthy();
  });
});
