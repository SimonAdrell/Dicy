import {fireEvent, render, screen} from '@testing-library/react-native';
import {PlayersScoreModal} from '../scoreModal';
import {gameHelperType} from '@helpers/Game/gameHelperType';
import {PlayerDto} from '@components/players/playerObject';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({t: (s: string) => s}),
}));
jest.mock('lottie-react-native', () => 'LottieView');

const makePlayer = (
  playerId: number,
  name: string,
  score: number,
): PlayerDto => ({
  playerId,
  name,
  imageUrl: '',
  plusImage: false,
  currentScore: score,
  order: playerId,
});

const renderWinners = (
  players: PlayerDto[],
  props: {finished?: boolean; onNewGame?: () => void} = {},
) =>
  render(
    <PlayersScoreModal
      visible
      onExit={() => {}}
      GameHelper={{getPlayers: () => players} as unknown as gameHelperType}
      {...props}
    />,
  );

const confetti = () =>
  screen.root?.queryAll(element => element.type === 'LottieView') ?? [];

describe('PlayersScoreModal', () => {
  it('lists players from highest to lowest score', async () => {
    await renderWinners([
      makePlayer(0, 'Alice', 120),
      makePlayer(1, 'Bob', 200),
      makePlayer(2, 'Cleo', 90),
    ]);

    expect(screen.getAllByText(/^\d+\.$/).map(e => e.props.children)).toEqual([
      [1, '.'],
      [2, '.'],
      [3, '.'],
    ]);
    expect(
      screen.getAllByText(/Alice|Bob|Cleo/).map(e => e.props.children),
    ).toEqual(['Bob', 'Alice', 'Cleo']);
  });

  it('gives players on the same score the same place', async () => {
    await renderWinners([
      makePlayer(0, 'Alice', 200),
      makePlayer(1, 'Bob', 200),
      makePlayer(2, 'Cleo', 90),
    ]);

    // Two winners, then third place: nobody is second.
    expect(screen.getAllByText('1.')).toHaveLength(2);
    expect(screen.queryByText('2.')).toBeNull();
    expect(screen.getAllByText('3.')).toHaveLength(1);
  });

  it('offers a new game only when told how to start one', async () => {
    const onNewGame = jest.fn();
    const {rerender} = await renderWinners([makePlayer(0, 'Alice', 120)]);
    expect(screen.queryByText('yatzyScreen.newGame')).toBeNull();

    await rerender(
      <PlayersScoreModal
        visible
        finished
        onNewGame={onNewGame}
        onExit={() => {}}
        GameHelper={
          {
            getPlayers: () => [makePlayer(0, 'Alice', 120)],
          } as unknown as gameHelperType
        }
      />,
    );
    await fireEvent.press(screen.getByText('yatzyScreen.newGame'));

    expect(onNewGame).toHaveBeenCalledTimes(1);
  });

  it('celebrates a finished game but not the standings mid-game', async () => {
    const view = await renderWinners([makePlayer(0, 'Alice', 120)], {
      finished: true,
    });
    expect(confetti()).toHaveLength(1);
    await view.unmount();

    await renderWinners([makePlayer(0, 'Alice', 120)], {finished: false});
    expect(confetti()).toHaveLength(0);
  });
});
