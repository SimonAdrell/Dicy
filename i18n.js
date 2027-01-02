import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import RNLanguageDetector from '@os-team/i18next-react-native-language-detector';
import enTranslation from './language/json/en/translation.json';
import svTranslation from './language/json/sv/translation.json';
import enPrivacyPolicy from './language/json/en/privacyPolicy.json';
import svPrivacyPolicy from './language/json/sv/privacyPolicy.json';

i18n
  .use(RNLanguageDetector)
  .use(initReactI18next)
  .init({
    debug: false,
    fallbackLng: 'en',
    supportedLngs: ['en', 'sv'],
    resources: {
      en: {
        translation: enTranslation,
        privacyPolicy: enPrivacyPolicy,
      },
      sv: {
        translation: svTranslation,
        privacyPolicy: svPrivacyPolicy,
      },
    },
    interpolation: {
      escapeValue: false // not needed for react
    },
  });

export default i18n;
