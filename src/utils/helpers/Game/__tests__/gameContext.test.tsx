import {fireEvent, render, screen} from '@testing-library/react-native';
import {Text} from 'react-native';
import {createMMKV} from 'react-native-mmkv';
import {GameProvider, useGame} from '../gameContext';
import gameHelper from '../gameHelper';
import {gameType} from '../gameType';
import {
  loadCurrentGame,
  saveCurrentGame,
} from '@helpers/Storage/game/currentGameStorage';

// Share one in-memory MMKV store so the tests can plant what an earlier or
// later version of the app left behind (see currentGameStorage.test.ts).
jest.mock('react-native-mmkv', () => {
  const actual = jest.requireActual('react-native-mmkv');
  const shared = actual.createMMKV();
  return {...actual, createMMKV: () => shared};
});

function Probe() {
  const {game, setGame} = useGame();
  return (
    <>
      <Text testID="type">{game?.gameType ?? 'none'}</Text>
      <Text
        testID="start"
        onPress={() =>
          setGame(gameHelper(undefined).generateNewGame(gameType.yatzy))
        }>
        start
      </Text>
      <Text testID="stop" onPress={() => setGame(undefined)}>
        stop
      </Text>
    </>
  );
}

const renderProbe = () =>
  render(
    <GameProvider>
      <Probe />
    </GameProvider>,
  );

describe('GameProvider', () => {
  it('starts without a game when none was saved', async () => {
    await renderProbe();

    expect(screen.getByTestId('type').props.children).toBe('none');
  });

  it('picks up the game that was saved by an earlier run of the app', async () => {
    saveCurrentGame(gameHelper(undefined).generateNewGame(gameType.maxiYatzy));

    await renderProbe();

    expect(screen.getByTestId('type').props.children).toBe(gameType.maxiYatzy);
  });

  it('saves the game whenever it changes', async () => {
    await renderProbe();

    await fireEvent.press(screen.getByTestId('start'));
    expect(loadCurrentGame([])?.gameType).toBe(gameType.yatzy);

    await fireEvent.press(screen.getByTestId('stop'));
    expect(loadCurrentGame([])).toBeUndefined();
  });

  it('leaves a saved game it cannot read where it is', async () => {
    const fromNewerVersion = JSON.stringify({version: 99});
    createMMKV().set('currentGame', fromNewerVersion);

    await renderProbe();

    expect(screen.getByTestId('type').props.children).toBe('none');
    expect(createMMKV().getString('currentGame')).toBe(fromNewerVersion);
  });

  it('starts without a game when the saved players cannot be read', async () => {
    saveCurrentGame(gameHelper(undefined).generateNewGame(gameType.yatzy));
    createMMKV().set('players', '{not json');

    await renderProbe();

    expect(screen.getByTestId('type').props.children).toBe('none');
    createMMKV().remove('players');
  });
});
