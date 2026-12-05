import {render, screen} from '@testing-library/react-native';
import BonusRow from '../bonusRow';
import {gameHelperType} from '@helpers/Game/gameHelperType';
import {PlayerDto} from '@components/players/playerObject';

const makePlayer = (id: number): PlayerDto => ({
  playerId: id,
  name: 'Alice',
  imageUrl: '',
  plusImage: false,
  currentScore: 0,
  order: 0,
});

const makeHelper = (
  upperScore: number,
  bonusLimit = 63,
  bonusScore = 50,
): gameHelperType =>
  ({
    getGame: () => ({bonusLimit, bonusScore}) as any,
    scoreHandler: () => ({
      getPlayersUpperScore: () => [{player: makePlayer(1), score: upperScore}],
    }),
  }) as unknown as gameHelperType;

describe('BonusRow', () => {
  it.each([
    ['nothing is scored yet', 0, '\u221263'],
    ['the player is part of the way there', 30, '\u221233'],
    ['one point is missing', 62, '\u22121'],
  ])('shows the points still missing when %s', async (_case, upper, text) => {
    await render(
      <BonusRow backgroundColor="#fff" GameHelper={makeHelper(upper)} />,
    );
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByText('+50')).toBeNull();
  });

  it.each([
    ['exactly on the limit', 63],
    ['above the limit', 80],
  ])('shows the bonus once it is earned: %s', async (_case, upper) => {
    await render(
      <BonusRow backgroundColor="#fff" GameHelper={makeHelper(upper)} />,
    );
    expect(screen.getByText('+50')).toBeTruthy();
  });

  it('uses the bonus and limit of the game', async () => {
    const {rerender} = await render(
      <BonusRow backgroundColor="#fff" GameHelper={makeHelper(80, 84, 100)} />,
    );
    expect(screen.getByText('\u22124')).toBeTruthy();

    await rerender(
      <BonusRow backgroundColor="#fff" GameHelper={makeHelper(84, 84, 100)} />,
    );
    expect(screen.getByText('+100')).toBeTruthy();
  });

  it('renders one cell per player, each with its own state', async () => {
    const helper = {
      getGame: () => ({bonusLimit: 63, bonusScore: 50}) as any,
      scoreHandler: () => ({
        getPlayersUpperScore: () => [
          {player: makePlayer(1), score: 0},
          {player: makePlayer(2), score: 63},
          {player: makePlayer(3), score: 60},
        ],
      }),
    } as unknown as gameHelperType;
    await render(<BonusRow backgroundColor="#fff" GameHelper={helper} />);

    expect(screen.getAllByTestId('bonusCell')).toHaveLength(3);
    expect(screen.getByText('\u221263')).toBeTruthy();
    expect(screen.getByText('+50')).toBeTruthy();
    expect(screen.getByText('\u22123')).toBeTruthy();
  });
});
