import {useEffect} from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import Icon from '@react-native-vector-icons/material-design-icons/static';
import {useTranslation} from 'react-i18next';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';

/** The only place in the app that holds the contact address. */
export const PRIVACY_CONTACT_EMAIL = 'simon@codebysimon.com';

type LabelledText = Readonly<{label?: string; text: string}>;

/** Shown in this order; see language/json/<language>/privacyPolicy.json. */
type PolicySection = Readonly<{
  heading: string;
  paragraphs?: string[];
  items?: LabelledText[];
  closing?: string[];
}>;

type PrivacyPolicyProps = Readonly<{onClose: () => void}>;

/** The whole privacy policy. The text is part of the app, so it works offline. */
export function PrivacyPolicy({onClose}: PrivacyPolicyProps) {
  const {t} = useTranslation(['privacyPolicy', 'translation']);
  const isDarkMode = useColorScheme() === 'dark';
  const textColor = SharedStyle(isDarkMode).onContainer;
  const title = t('title');
  const summary = t('summary', {returnObjects: true}) as LabelledText;
  const sections = t('sections', {returnObjects: true}) as PolicySection[];

  // The policy replaces the settings inside the open dialog, which a screen
  // reader does not notice by itself.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(title);
  }, [title]);

  const labelled = ({label, text}: LabelledText) => (
    <>
      {label !== undefined && <Text style={styles.bold}>{label} </Text>}
      {text}
    </>
  );
  const paragraph = (text: string) => (
    <Text key={text} style={[styles.text, textColor]}>
      {text}
    </Text>
  );

  return (
    <View
      testID="privacyPolicy"
      style={[modalStyle(isDarkMode).modalView, styles.card]}>
      <View style={styles.titleRow}>
        <Text
          accessibilityRole="header"
          style={[styles.title, styles.bold, textColor]}>
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('translation:settings.privacyPolicy.close')}
          onPress={onClose}
          style={styles.closeButton}>
          <Icon name="close" style={[styles.closeIcon, textColor]} />
        </Pressable>
      </View>
      <ScrollView>
        {paragraph(t('effective'))}
        <Text style={[styles.text, textColor]}>{labelled(summary)}</Text>
        {sections.map(({heading, paragraphs, items, closing}) => (
          <View key={heading}>
            <Text
              accessibilityRole="header"
              style={[styles.heading, styles.bold, textColor]}>
              {heading}
            </Text>
            {paragraphs?.map(paragraph)}
            {items?.map(item => (
              <Text key={item.text} style={[styles.text, textColor]}>
                {'• '}
                {labelled(item)}
              </Text>
            ))}
            {closing?.map(paragraph)}
          </View>
        ))}
        {/* Plain text that can be copied: the app opens no links. */}
        <Text selectable style={[styles.text, textColor]}>
          {t('contact', {email: PRIVACY_CONTACT_EMAIL})}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // As tall as the text, up to the height of the screen.
  card: {flexShrink: 1, width: '100%', maxWidth: 600, margin: 0},
  titleRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  title: {flex: 1, fontSize: 20},
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {fontSize: 28},
  heading: {fontSize: 18, marginTop: 12, marginBottom: 8},
  text: {fontSize: 16, lineHeight: 23, marginBottom: 8},
  bold: {fontWeight: 'bold'},
});
