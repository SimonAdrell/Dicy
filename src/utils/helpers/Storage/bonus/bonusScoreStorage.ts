import {createMMKV} from 'react-native-mmkv';
import {gameType} from '@helpers/Game/gameType';

const storage = createMMKV();

const bonusScoreKey = (typeOfGame: gameType): string => {
  switch (typeOfGame) {
    case gameType.maxiYatzy:
      return 'bonusScore_maxiYatzy';
    case gameType.yatzy:
      return 'bonusScore_yatzy';
  }
};

const bonusScoreStorage = (key: string): ItemStorage<number> => {
  return {
    save: (value: number) => storage.set(key, value),
    get: () => storage.getNumber(key),
    addListener: (onValueChanged: (key: string) => void): storageListener => {
      const addedListener = storage.addOnValueChangedListener(onValueChanged);
      return {
        remove: () => {
          addedListener.remove();
        },
      };
    },
  };
};

export {bonusScoreStorage, bonusScoreKey};
