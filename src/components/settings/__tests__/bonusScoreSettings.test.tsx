import {fireEvent, render, screen} from '@testing-library/react-native';
import {BonusScoreSettings} from '../bonusScoreSettings';
import {gameType} from '@helpers/Game/gameType';
import gameHelper from '@helpers/Game/gameHelper';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({t: (s: string) => s}),
}));

describe('BonusScoreSettings', () => {
  it('shows the rule defaults for the points needed and the bonus', async () => {
    await render(<BonusScoreSettings />);

    expect(
      screen.getByTestId(`bonusLimit_${gameType.maxiYatzy}`).props.value,
    ).toBe('84');
    expect(screen.getByTestId(`bonusLimit_${gameType.yatzy}`).props.value).toBe(
      '63',
    );
    expect(
      screen.getByTestId(`bonusScore_${gameType.maxiYatzy}`).props.value,
    ).toBe('100');
    expect(screen.getByTestId(`bonusScore_${gameType.yatzy}`).props.value).toBe(
      '50',
    );
  });

  it('uses the points needed that are set here in the next game', async () => {
    await render(<BonusScoreSettings />);

    await fireEvent.changeText(
      screen.getByTestId(`bonusLimit_${gameType.yatzy}`),
      '70',
    );

    expect(
      gameHelper(undefined).generateNewGame(gameType.yatzy).bonusLimit,
    ).toBe(70);
    expect(
      gameHelper(undefined).generateNewGame(gameType.maxiYatzy).bonusLimit,
    ).toBe(84);
  });
});
