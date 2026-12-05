import {render, screen} from '@testing-library/react-native';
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

const renderWinners = (players: PlayerDto[]) =>
  render(
    <PlayersScoreModal
      visible
      onExit={() => {}}
      GameHelper={{getPlayers: () => players} as unknown as gameHelperType}
    />,
  );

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
});
