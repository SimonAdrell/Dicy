import {fireEvent, render, screen} from '@testing-library/react-native';
import {AddScoreModal} from '../scoreModal';
import {PlayerDto} from '@components/players/playerObject';
import {GameScore} from '@helpers/Game/GameScore';
import {PlayerScore} from '@helpers/Game/PlayerScore';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (s: string) => s,
    i18n: {changeLanguage: () => new Promise(() => {})},
  }),
}));

const playerA: PlayerDto = {
  playerId: 0,
  name: 'Alice',
  imageUrl: '',
  plusImage: false,
  currentScore: 0,
  order: 0,
};

const onesScore: GameScore = {id: 'ones', topScore: 6};
const aliceCell: PlayerScore = {
  player: playerA,
  isRemoved: false,
  score: undefined,
};

const defaultProps = {
  players: [playerA],
  scoreToBeUpdated: onesScore,
  playerScore: aliceCell,
  visible: true,
  onExit: jest.fn(),
  hideModal: jest.fn(),
};

/* ── Save behaviour ─────────────────────────────────────────────── */

describe('AddScoreModal — onSave', () => {
  it('calls onExit with the entered score when a value is typed then Save', async () => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);

    await fireEvent.changeText(screen.getByTestId('scoreInput'), '5');
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({score: 5, isRemoved: false}),
      onesScore,
    );
  });

  it('calls onExit with undefined when nothing changed', async () => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);

    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(undefined, onesScore);
  });

  it('passes isRemoved=true when the cross-out toggle is switched', async () => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);

    await fireEvent(screen.getByTestId('crossOutSwitch'), 'valueChange', true);

    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({isRemoved: true}),
      onesScore,
    );
  });
});

describe('AddScoreModal — Android back button', () => {
  it('closes without saving', async () => {
    const onExit = jest.fn();
    const hideModal = jest.fn();
    await render(
      <AddScoreModal {...defaultProps} onExit={onExit} hideModal={hideModal} />,
    );
    await fireEvent.changeText(screen.getByTestId('scoreInput'), '5');

    const modal = screen.root?.queryAll(element => element.type === 'Modal')[0];
    expect(modal).toBeDefined();
    await fireEvent(modal!, 'requestClose');

    expect(onExit).toHaveBeenCalledWith(undefined, onesScore);
    expect(hideModal).toHaveBeenCalledTimes(1);
  });
});

describe('AddScoreModal — score validation', () => {
  const saveWith = async (text: string) => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);
    await fireEvent.changeText(screen.getByTestId('scoreInput'), text);
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));
    return onExit;
  };

  it('accepts the highest score the category allows', async () => {
    const onExit = await saveWith('6');

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({score: 6}),
      onesScore,
    );
  });

  it.each(['7', '55', '1.5', '-1', 'abc'])(
    'refuses %s and keeps the dialog open',
    async text => {
      const onExit = await saveWith(text);

      expect(onExit).not.toHaveBeenCalled();
      expect(screen.getByTestId('scoreError')).toBeTruthy();
    },
  );

  it('lets the score be corrected after an error', async () => {
    const onExit = await saveWith('7');

    await fireEvent.changeText(screen.getByTestId('scoreInput'), '4');
    expect(screen.queryByTestId('scoreError')).toBeNull();
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({score: 4}),
      onesScore,
    );
  });

  it('still allows crossing out whatever was typed', async () => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);
    await fireEvent.changeText(screen.getByTestId('scoreInput'), '99');
    await fireEvent(screen.getByTestId('crossOutSwitch'), 'valueChange', true);
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({isRemoved: true, score: undefined}),
      onesScore,
    );
  });
});

/* ── Zero and corrections ───────────────────────────────────────── */

describe('AddScoreModal — zero and corrections', () => {
  it('crosses the cell out when 0 is entered, as on paper', async () => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);

    await fireEvent.changeText(screen.getByTestId('scoreInput'), '0');
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({isRemoved: true, score: undefined}),
      onesScore,
    );
  });

  it('clears the cell when the score is deleted', async () => {
    const onExit = jest.fn();
    await render(
      <AddScoreModal
        {...defaultProps}
        playerScore={{...aliceCell, score: 4}}
        onExit={onExit}
      />,
    );

    await fireEvent.changeText(screen.getByTestId('scoreInput'), '');
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({isRemoved: false, score: undefined}),
      onesScore,
    );
  });

  it('counts a crossed-out cell again when a score is typed into it', async () => {
    const onExit = jest.fn();
    await render(<AddScoreModal {...defaultProps} onExit={onExit} />);

    await fireEvent(screen.getByTestId('crossOutSwitch'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('scoreInput'), '3');
    await fireEvent.press(screen.getByText('yatzyScreen.savePoints'));

    expect(onExit).toHaveBeenCalledWith(
      expect.objectContaining({isRemoved: false, score: 3}),
      onesScore,
    );
  });
});

describe('AddScoreModal — keyboard', () => {
  it('lets Save be tapped while the keyboard is open', async () => {
    await render(<AddScoreModal {...defaultProps} />);

    expect(screen.getByTestId('scoreModalScroll').props).toMatchObject({
      keyboardShouldPersistTaps: 'handled',
    });
  });
});
