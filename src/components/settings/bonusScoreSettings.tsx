import {useState} from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
  ViewProps,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  bonusLimitKey,
  bonusScoreKey,
  bonusScoreStorage,
} from '@helpers/Storage/bonus/bonusScoreStorage';
import {gameType} from '@helpers/Game/gameType';
import {bonusLimit, defaultBonusScore} from '@helpers/Game/gameRules';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';

type NumberInputProps = Readonly<{
  label: string;
  storage: ItemStorage<number>;
  defaultValue: number;
  testID?: string;
}>;

function NumberInput({label, storage, defaultValue, testID}: NumberInputProps) {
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
    <TextInput
      testID={testID}
      style={[mStyle.textInput, styles.input]}
      keyboardType="number-pad"
      accessibilityLabel={label}
      maxLength={4}
      value={text}
      onChangeText={onChange}
      onEndEditing={commit}
      onSubmitEditing={commit}
    />
  );
}

const GAMES = [
  {type: gameType.maxiYatzy, labelKey: 'settings.bonusScoreSettings.maxiYatzy'},
  {type: gameType.yatzy, labelKey: 'settings.bonusScoreSettings.yatzy'},
] as const;

/** Per game type: the upper-section total needed and the bonus it gives. */
export function BonusScoreSettings(options: Readonly<ViewProps>) {
  const {t} = useTranslation();
  const isDarkMode = useColorScheme() === 'dark';
  const sStyle = SharedStyle(isDarkMode);
  const neededLabel = t('settings.bonusScoreSettings.needed');
  const bonusLabel = t('settings.bonusScoreSettings.bonus');

  return (
    <View {...options}>
      <Text style={[styles.header, sStyle.onContainer]}>
        {t('settings.bonusScoreSettings.header')}
      </Text>
      <View style={styles.row}>
        <View style={styles.nameCell} />
        <Text style={[styles.columnLabel, sStyle.onContainerMuted]}>
          {neededLabel}
        </Text>
        <Text style={[styles.columnLabel, sStyle.onContainerMuted]}>
          {bonusLabel}
        </Text>
      </View>
      {GAMES.map(({type, labelKey}) => {
        const name = t(labelKey);
        return (
          <View style={styles.row} key={type}>
            <Text
              style={[styles.nameCell, styles.name, sStyle.onContainer]}
              numberOfLines={2}>
              {name}
            </Text>
            <NumberInput
              testID={`bonusLimit_${type}`}
              label={`${name}, ${neededLabel}`}
              storage={bonusScoreStorage(bonusLimitKey(type))}
              defaultValue={bonusLimit(type)}
            />
            <NumberInput
              testID={`bonusScore_${type}`}
              label={`${name}, ${bonusLabel}`}
              storage={bonusScoreStorage(bonusScoreKey(type))}
              defaultValue={defaultBonusScore(type)}
            />
          </View>
        );
      })}
      <Text style={[styles.note, sStyle.onContainerMuted]}>
        {t('settings.bonusScoreSettings.note')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {fontSize: 18, fontWeight: 'bold', marginBottom: 8},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  nameCell: {flex: 1},
  name: {fontSize: 16, fontWeight: '600'},
  columnLabel: {width: 64, fontSize: 12, textAlign: 'center'},
  input: {width: 64, marginBottom: 0, textAlign: 'center', paddingLeft: 0},
  note: {fontSize: 12, marginTop: 4},
});
