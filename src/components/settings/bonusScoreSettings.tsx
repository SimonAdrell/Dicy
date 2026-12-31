import {useRef, useState} from 'react';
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
import {
  bonusLimit,
  defaultBonusScore,
  maxUpperTotal,
} from '@helpers/Game/gameRules';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';

type NumberInputProps = Readonly<{
  label: string;
  storage: ItemStorage<number>;
  defaultValue: number;
  min: number;
  max: number;
  testID?: string;
}>;

function NumberInput({
  label,
  storage,
  defaultValue,
  min,
  max,
  testID,
}: NumberInputProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const current = () => storage.get() ?? defaultValue;
  const [text, setText] = useState(() => String(current()));
  // The value to go back to when the field is left empty or out of range.
  const lastGood = useRef(current());
  const mStyle = modalStyle(isDarkMode);

  const parse = (value: string): number | undefined => {
    const parsed = /^\d+$/.test(value) ? Number.parseInt(value, 10) : undefined;
    return parsed !== undefined && parsed >= min && parsed <= max
      ? parsed
      : undefined;
  };

  // Only a changed value is written, so just visiting the field does not pin
  // the default.
  const save = (value: number) => {
    if (value !== current()) {
      storage.save(value);
    }
  };

  // Saved as it is typed: the number pad on iOS has no key that ends editing.
  // Halfway through ("84" -> "8" -> "") the earlier value is put back.
  const onChange = (value: string) => {
    setText(value);
    save(parse(value) ?? lastGood.current);
  };

  const commit = () => {
    lastGood.current = parse(text) ?? lastGood.current;
    save(lastGood.current);
    setText(String(lastGood.current));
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
              min={1}
              max={maxUpperTotal(type)}
            />
            <NumberInput
              testID={`bonusScore_${type}`}
              label={`${name}, ${bonusLabel}`}
              storage={bonusScoreStorage(bonusScoreKey(type))}
              defaultValue={defaultBonusScore(type)}
              min={0}
              max={9999}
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
