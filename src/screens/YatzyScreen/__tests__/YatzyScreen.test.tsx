import {fireEvent, render, screen, within} from '@testing-library/react-native';
import {Alert} from 'react-native';
import YatzyScreen from '../YatzyScreen';
import {GameProvider} from '@helpers/Game/gameContext';
import {gameType} from '@helpers/Game/gameType';
import gameHelper from '@helpers/Game/gameHelper';
import {PlayerDto} from '@components/players/playerObject';
import {Game} from '@helpers/Game/Game';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (s: string) => s,
    i18n: {changeLanguage: () => new Promise(() => {})},
  }),
}));

// The screen is rendered without a navigator here.
const mockUsePreventRemove = jest.fn();
jest.mock('@react-navigation/native', () => ({
  usePreventRemove: (...args: unknown[]) => mockUsePreventRemove(...args),
}));

let mockSeededGame: Game | undefined;

jest.mock('@helpers/Game/gameContext', () => {
  const React = require('react');
  const Ctx = React.createContext(undefined);
  const GameProvider = ({children}: {children: React.ReactNode}) => {
    const [game, setGame] = React.useState(mockSeededGame);
    return React.createElement(
      Ctx.Provider,
      {value: {game, setGame}},
      children,
    );
  };
  const useGame = () => React.useContext(Ctx);
  return {GameProvider, useGame};
});

jest.mock('@helpers/Storage/player/playerHandler', () => ({
  __esModule: true,
  default: () => ({
    getPlayers: () => [],
    savePlayers: () => {},
    setListener: () => ({remove: () => {}}),
  }),
}));

const makePlayer = (id: number, name: string): PlayerDto => ({
  playerId: id,
  name,
  imageUrl: '',
  plusImage: false,
  currentScore: 0,
  order: id,
});

function seedGame(players: PlayerDto[], type = gameType.maxiYatzy): Game {
  const helper = gameHelper(undefined);
  helper.generateNewGame(type);
  helper.setPlayers(players);
  return helper.getGame();
}

/** A game where every cell but the first player's "ones" is crossed out. */
function seedAlmostFinishedGame(players: PlayerDto[]): Game {
  const helper = gameHelper(seedGame(players));
  const rows = () => {
    const game = helper.getGame();
    return [
      ...(game.upper ?? []),
      ...(game.middle ?? []),
      ...(game.lower ?? []),
    ];
  };
  const cellCount = rows().length * players.length;
  for (let i = 1; i < cellCount; i++) {
    const row = rows()[Math.floor(i / players.length)];
    const cell = row.PlayerScore[i % players.length];
    helper
      .scoreHandler()
      .updatePlayerScore(row.score, {...cell, isRemoved: true});
  }
  return helper.getGame();
}

function renderGame(game: Game, navigation: object = {}) {
  mockSeededGame = game;
  return render(
    <GameProvider>
      <YatzyScreen navigation={navigation as any} route={{} as any} />
    </GameProvider>,
  );
}

function renderYatzyScreen(players: PlayerDto[]) {
  return renderGame(seedGame(players));
}

async function enterScore(score: string) {
  await fireEvent.press(screen.getAllByTestId('scoreCell')[0]);
  await fireEvent.changeText(
    (await screen.findAllByTestId('scoreInput'))[0],
    score,
  );
  await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));
}

const texts = (testID: string) =>
  screen
    .getAllByTestId(testID)
    .map(cell => within(cell).getByText(/.*/).props.children);

const lastGuardedState = () => mockUsePreventRemove.mock.calls.at(-1)?.[0];

describe('YatzyScreen integration', () => {
  it('renders one column header per player', async () => {
    const a = makePlayer(0, 'Alice');
    const b = makePlayer(1, 'Bob');
    await renderYatzyScreen([a, b]);

    expect(await screen.findByText(/Alice/)).toBeTruthy();
    expect(await screen.findByText(/Bob/)).toBeTruthy();
  });

  it('renders the expected total of cells (one per player per row) without crashing', async () => {
    const a = makePlayer(0, 'Alice');
    const b = makePlayer(1, 'Bob');
    const {getAllByTestId} = await renderYatzyScreen([a, b]);

    const cells = getAllByTestId('scoreCell');
    // 6 upper + 13 middle (maxiYatzy) + 1 lower = 20 rows, × 2 players = 40
    // score cells.
    expect(cells).toHaveLength(40);
  });

  it('does not crash when a cell is pressed on the live screen', async () => {
    const a = makePlayer(0, 'Alice');
    const b = makePlayer(1, 'Bob');
    const {getAllByTestId} = await renderYatzyScreen([a, b]);

    const cells = getAllByTestId('scoreCell');
    await expect(fireEvent.press(cells[0])).resolves.toBeUndefined();
  });

  it('shows an entered score on the sheet, in the upper sum and in the total', async () => {
    await renderYatzyScreen([makePlayer(0, 'Alice')]);

    await enterScore('4');

    // In the "ones" cell, in the sum row and in the total row.
    expect(await screen.findAllByText('4')).toHaveLength(3);
  });

  it('keeps a running total per player at the foot of the sheet', async () => {
    await renderYatzyScreen([makePlayer(0, 'Alice'), makePlayer(1, 'Bob')]);
    expect(texts('totalCell')).toEqual(['0', '0']);

    await enterScore('4');

    expect(texts('totalCell')).toEqual(['4', '0']);
  });

  it('shows how far each player is from the bonus', async () => {
    await renderYatzyScreen([makePlayer(0, 'Alice'), makePlayer(1, 'Bob')]);

    await enterScore('4');

    // Maxi Yatzy: the bonus is at 84.
    expect(texts('bonusCell')).toEqual(['\u221280', '\u221284']);
  });

  it.each([
    [gameType.maxiYatzy, 'yatzyScreen.yatzy.maxiYatzy'],
    [gameType.yatzy, 'yatzyScreen.yatzy.yatzy'],
  ])('names the last row after the game (%s)', async (type, label) => {
    await renderGame(seedGame([makePlayer(0, 'Alice')], type));

    expect(screen.getByText(label)).toBeTruthy();
  });

  it('goes back from the chevron in the header', async () => {
    const goBack = jest.fn();
    await renderGame(seedGame([makePlayer(0, 'Alice')]), {goBack});

    await fireEvent.press(screen.getByTestId('sheetBack'));

    expect(goBack).toHaveBeenCalledTimes(1);
  });

  describe('standings and the next game', () => {
    it('offers the standings, without a new game, while the game is on', async () => {
      await renderYatzyScreen([makePlayer(0, 'Alice')]);

      expect(screen.queryByText('yatzyScreen.showWinner')).toBeNull();
      await fireEvent.press(screen.getByText('yatzyScreen.showScores'));

      expect(await screen.findByText('yatzyScreen.close')).toBeTruthy();
      expect(screen.queryByText('yatzyScreen.newGame')).toBeNull();
    });

    it('starts the next game for the same players from the winner dialog', async () => {
      const players = [makePlayer(0, 'Alice'), makePlayer(1, 'Bob')];
      await renderGame(seedAlmostFinishedGame(players));
      expect(screen.getByText('yatzyScreen.showScores')).toBeTruthy();

      // The last open cell completes the sheet.
      await enterScore('5');
      expect(texts('totalCell')).toEqual(['5', '0']);
      await fireEvent.press(await screen.findByText('yatzyScreen.showWinner'));
      await fireEvent.press(await screen.findByText('yatzyScreen.newGame'));

      expect(await screen.findByText('yatzyScreen.showScores')).toBeTruthy();
      expect(texts('totalCell')).toEqual(['0', '0']);
      // Both players are still on the sheet: 20 rows each.
      expect(screen.getAllByTestId('scoreCell')).toHaveLength(40);
      expect(lastGuardedState()).toBe(false);
    });
  });

  describe('leaving the game', () => {
    type PreventRemoveArgs = [
      boolean,
      (event: {data: {action: unknown}}) => void,
    ];
    const lastGuard = () =>
      mockUsePreventRemove.mock.calls.at(-1) as PreventRemoveArgs;

    async function renderWithNavigation() {
      const dispatch = jest.fn();
      mockSeededGame = seedGame([makePlayer(0, 'Alice')]);
      await render(
        <GameProvider>
          <YatzyScreen navigation={{dispatch} as any} route={{} as any} />
        </GameProvider>,
      );
      return dispatch;
    }

    beforeEach(() => {
      mockUsePreventRemove.mockClear();
    });

    it('does not guard an empty sheet', async () => {
      await renderWithNavigation();

      expect(lastGuard()[0]).toBe(false);
    });

    it('guards the sheet once a score has been entered', async () => {
      await renderWithNavigation();

      await enterScore('3');

      expect(lastGuard()[0]).toBe(true);
    });

    it('asks first and only leaves when confirmed', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const dispatch = await renderWithNavigation();
      await enterScore('3');
      const action = {type: 'GO_BACK'};

      lastGuard()[1]({data: {action}});

      expect(alert).toHaveBeenCalledTimes(1);
      expect(dispatch).not.toHaveBeenCalled();
      const buttons = alert.mock.calls[0][2] ?? [];
      buttons.find(b => b.style === 'cancel')?.onPress?.();
      expect(dispatch).not.toHaveBeenCalled();
      buttons.find(b => b.style === 'destructive')?.onPress?.();
      expect(dispatch).toHaveBeenCalledWith(action);
      alert.mockRestore();
    });
  });
});
