import {
  Image,
  Pressable,
  Text,
  useColorScheme,
  View,
  ViewProps,
} from 'react-native';
import {languageStorage} from '@helpers/Storage/language/languageStorage';
import styles from './languageSettings.styles';
import {useTranslation} from 'react-i18next';
import {SharedStyle} from '@styles/sharedStyle';
type LanguageSettingsProps = Readonly<ViewProps>;

const selectedCardStyle = {
  borderRadius: 18,
  borderColor: '#FFC700',
  borderWidth: 2,
};
// Full opacity: dimmed, the label failed contrast on the dark modal.
const unselectedCardStyle = {
  borderRadius: 18,
  borderColor: 'transparent',
  borderWidth: 2,
};

const LANGUAGES = [
  {code: 'en', flag: require('../../../assets/flags/en.png')},
  {code: 'sv', flag: require('../../../assets/flags/se.png')},
] as const;

export function LanguageSettings(options: LanguageSettingsProps) {
  const {t, i18n} = useTranslation();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    const storage: ItemStorage<string> = languageStorage('lang');
    storage.save(lng);
  };
  const sStyle = SharedStyle(isDarkMode);
  return (
    <View {...options}>
      <Text style={[styles.sectionHeader, sStyle.onContainer]}>
        {t('settings.languageSettings.header')}
      </Text>
      {/* Side by side, so the bonus settings below fit on the screen too. */}
      <View style={styles.languageRow}>
        {LANGUAGES.map(({code, flag}) => {
          const isSelected = i18n.resolvedLanguage === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="radio"
              accessibilityState={{checked: isSelected}}
              onPress={() => changeLanguage(code)}
              style={[
                styles.languageOption,
                isSelected
                  ? {...sStyle.itemSelected, ...selectedCardStyle}
                  : {...sStyle.itemBackground, ...unselectedCardStyle},
              ]}>
              <Image source={flag} style={styles.flag} />
              <Text style={[styles.languageName, sStyle.fontColor]}>
                {t(`settings.languageSettings.${code}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
