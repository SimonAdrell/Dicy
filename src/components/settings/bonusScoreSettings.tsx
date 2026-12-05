import {useState} from 'react';
import {Text, TextInput, useColorScheme, View, ViewProps} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  bonusScoreKey,
  bonusScoreStorage,
} from '@helpers/Storage/bonus/bonusScoreStorage';
import {gameType} from '@helpers/Game/gameType';
import {defaultBonusScore} from '@helpers/Game/gameRules';
import {modalStyle} from '@styles/sharedStyle';
import styles from './languageSettings.styles';

type BonusInputProps = Readonly<{
  label: string;
  storage: ItemStorage<number>;
  defaultValue: number;
}>;

function BonusInput({label, storage, defaultValue}: BonusInputProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const [text, setText] = useState(() => String(storage.get() ?? defaultValue));
  const mStyle = modalStyle(isDarkMode);

  // Saved as it is typed: the number pad on iOS has no key that ends editing.
  const onChange = (value: string) => {
    setText(value);
    if (/^\d+$/.test(value)) {
      storage.save(Number.parseInt(value, 10));
    }
  };

  const commit = () => {
    const parsed = Number.parseInt(text, 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      storage.save(parsed);
      setText(String(parsed));
      return;
    }
    setText(String(storage.get() ?? defaultValue));
  };

  return (
    <View style={[mStyle.playerRow, {alignItems: 'center'}]}>
      <View style={{flex: 2, paddingLeft: 10}}>
        <Text
          style={[
            styles.gameNameText,
            mStyle.modalText,
            {fontSize: 18, marginBottom: 0, textAlign: 'left'},
          ]}>
          {label}
        </Text>
      </View>
      <View style={{flex: 1}}>
        <TextInput
          style={[
            mStyle.textInput,
            {width: 80, marginBottom: 0, color: isDarkMode ? '#fff' : '#000'},
          ]}
          keyboardType="number-pad"
          accessibilityLabel={label}
          maxLength={4}
          value={text}
          onChangeText={onChange}
          onEndEditing={commit}
          onSubmitEditing={commit}
        />
      </View>
    </View>
  );
}

export function BonusScoreSettings(options: Readonly<ViewProps>) {
  const {t} = useTranslation();
  const isDarkMode = useColorScheme() === 'dark';
  const mStyle = modalStyle(isDarkMode);

  const maxiStorage: ItemStorage<number> = bonusScoreStorage(
    bonusScoreKey(gameType.maxiYatzy),
  );
  const yatzyStorage: ItemStorage<number> = bonusScoreStorage(
    bonusScoreKey(gameType.yatzy),
  );

  return (
    <View {...options}>
      <View style={mStyle.playerRow}>
        <Text style={[styles.sectionHeader, mStyle.modalText]}>
          {t('settings.bonusScoreSettings.header')}
        </Text>
      </View>
      <BonusInput
        label={t('settings.bonusScoreSettings.maxiYatzy')}
        storage={maxiStorage}
        defaultValue={defaultBonusScore(gameType.maxiYatzy)}
      />
      <BonusInput
        label={t('settings.bonusScoreSettings.yatzy')}
        storage={yatzyStorage}
        defaultValue={defaultBonusScore(gameType.yatzy)}
      />
    </View>
  );
}
