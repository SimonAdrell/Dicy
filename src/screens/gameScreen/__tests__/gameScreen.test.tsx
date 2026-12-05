import {act, fireEvent, render, screen} from '@testing-library/react-native';
import {Alert, AlertButton} from 'react-native';
import GameScreen from '../gameScreen';
import {GameProvider} from '@helpers/Game/gameContext';
import gameHelper from '@helpers/Game/gameHelper';
import {gameType} from '@helpers/Game/gameType';
import {
  loadCurrentGame,
  saveCurrentGame,
} from '@helpers/Storage/game/currentGameStorage';
import {PlayerDto} from '@components/players/playerObject';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({t: (s: string) => s, i18n: {}}),
}));

const makePlayer = (playerId: number, name: string): PlayerDto => ({
  playerId,
  name,
  imageUrl: '',
  plusImage: false,
  currentScore: 0,
  order: playerId,
});

/** Saves a Yatzy game for Alice and Bob, as an earlier run of the app would. */
function saveGame({
  withScore,
  finished = false,
}: {
  withScore: boolean;
  finished?: boolean;
}) {
  const helper = gameHelper(undefined);
  helper.generateNewGame(gameType.yatzy);
  helper.setPlayers([makePlayer(0, 'Alice'), makePlayer(1, 'Bob')]);
  if (withScore) {
    const ones = (helper.getGame().upper ?? [])[0];
    helper
      .scoreHandler()
      .updatePlayerScore(ones.score, {...ones.PlayerScore[0], score: 3});
  }
  if (finished) {
    const game = helper.getGame();
    [...(game.upper ?? []), ...(game.middle ?? []), ...(game.lower ?? [])]
      .flatMap(row => row.PlayerScore.map(cell => ({row, cell})))
      .forEach(({row, cell}) =>
        helper
          .scoreHandler()
          .updatePlayerScore(row.score, {...cell, isRemoved: true}),
      );
  }
  saveCurrentGame(helper.getGame());
}

async function renderGameScreen() {
  const navigate = jest.fn();
  await render(
    <GameProvider>
      <GameScreen navigation={{navigate} as any} route={{} as any} />
    </GameProvider>,
  );
  return navigate;
}

describe('GameScreen', () => {
  let alert: jest.SpyInstance;

  beforeEach(() => {
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    alert.mockRestore();
  });

  it('shows each game with its rules', async () => {
    await renderGameScreen();

    // Maxi Yatzy: 20 categories, bonus at 84. Yatzy: 15 categories, bonus at 63.
    expect(screen.getByText('20')).toBeTruthy();
    expect(screen.getByText('84')).toBeTruthy();
    expect(screen.getByText('15')).toBeTruthy();
    expect(screen.getByText('63')).toBeTruthy();
  });

  it('starts a game straight away when there is nothing to lose', async () => {
    saveGame({withScore: false});
    const navigate = await renderGameScreen();

    expect(screen.queryByTestId('continueGame')).toBeNull();
    await fireEvent.press(screen.getByText('gameType.maxiYatzy.name'));

    expect(alert).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('PlayerPicker');
    expect(loadCurrentGame([])?.gameType).toBe(gameType.maxiYatzy);
  });

  it('offers to continue a saved game that has scores', async () => {
    saveGame({withScore: true});
    const navigate = await renderGameScreen();

    expect(screen.getByText('gameType.yatzy.name · Alice, Bob')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('continueGame'));

    expect(navigate).toHaveBeenCalledWith('Yatzy');
  });

  it('asks before a new game replaces one with scores', async () => {
    saveGame({withScore: true});
    const navigate = await renderGameScreen();

    await fireEvent.press(screen.getByText('gameType.maxiYatzy.name'));

    expect(alert).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
    expect(loadCurrentGame([])?.gameType).toBe(gameType.yatzy);
  });

  it('replaces the saved game once the player confirms', async () => {
    saveGame({withScore: true});
    const navigate = await renderGameScreen();
    await fireEvent.press(screen.getByText('gameType.maxiYatzy.name'));

    const buttons: AlertButton[] = alert.mock.calls[0][2] ?? [];
    const confirm = buttons.find(b => b.style === 'destructive');
    expect(confirm?.text).toBe('gameScreen.replaceConfirm');
    await act(async () => confirm?.onPress?.());

    expect(navigate).toHaveBeenCalledWith('PlayerPicker');
    const next = loadCurrentGame([]);
    expect(next?.gameType).toBe(gameType.maxiYatzy);
    // Same players, empty sheet.
    expect(next?.players?.map(p => p.name)).toEqual(['Alice', 'Bob']);
    expect(next?.players?.map(p => p.currentScore)).toEqual([0, 0]);
    expect(next?.upper?.[0].PlayerScore[0].score).toBeUndefined();
    expect(screen.queryByTestId('continueGame')).toBeNull();
  });

  it('does not ask when the saved sheet is finished', async () => {
    saveGame({withScore: true, finished: true});
    const navigate = await renderGameScreen();

    expect(screen.getByTestId('continueGame')).toBeTruthy();
    await fireEvent.press(screen.getByText('gameType.maxiYatzy.name'));

    expect(alert).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('PlayerPicker');
  });
});
