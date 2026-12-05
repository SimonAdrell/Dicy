import {
  createContext,
  Dispatch,
  ReactElement,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Game} from './Game';
import {
  loadCurrentGame,
  saveCurrentGame,
} from '@helpers/Storage/game/currentGameStorage';
import playerStorageHandler from '@helpers/Storage/player/playerHandler';

type GameContextType = {
  game: Game | undefined;
  setGame: Dispatch<SetStateAction<Game | undefined>>;
};

const GameContext = createContext<GameContextType | undefined>(undefined);

function useGame(): GameContextType {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within an GameProvider');
  }
  return context;
}

const loadSavedGame = (): Game | undefined => {
  try {
    return loadCurrentGame(playerStorageHandler().getPlayers());
  } catch {
    return undefined;
  }
};

const GameProvider = (props: {children: ReactNode}): ReactElement => {
  // The game is kept on the device so it survives the app being closed.
  const [game, setGame] = useState<Game | undefined>(loadSavedGame);
  const loaded = useRef(false);
  useEffect(() => {
    // Nothing has changed on the first run. Skipping it also leaves a saved
    // game this version could not read where it is.
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    saveCurrentGame(game);
  }, [game]);
  const value = useMemo(() => ({game, setGame}), [game]);

  return <GameContext.Provider {...props} value={value} />;
};

export {GameProvider, useGame};
