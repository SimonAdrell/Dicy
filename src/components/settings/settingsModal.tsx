import {useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import Modal from 'react-native-modal';
import {useTranslation} from 'react-i18next';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';
import {LanguageSettings} from '@components/settings/languageSettings';
import {BonusScoreSettings} from '@components/settings/bonusScoreSettings';
import {PrivacyPolicy} from '@components/settings/privacyPolicy';

type SettingsModalOptions = Readonly<{
  visible: boolean;
  onExit: () => void;
}>;

export function SettingsModal(options: SettingsModalOptions) {
  const {t} = useTranslation();
  const [policyVisible, setPolicyVisible] = useState(false);
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const closePolicy = () => setPolicyVisible(false);
  // Android back, or a tap outside: one step back, so the policy first.
  const goBack = () => {
    if (policyVisible) {
      closePolicy();
      return;
    }
    options.onExit();
  };
  const mStyle = modalStyle(isDarkMode);

  return (
    <View>
      <Modal
        useNativeDriver
        useNativeDriverForBackdrop
        style={mStyle.modal}
        isVisible={options.visible}
        avoidKeyboard={true}
        onBackdropPress={goBack}
        onBackButtonPress={goBack}>
        {policyVisible ? (
          <View style={styles.policy}>
            <PrivacyPolicy onClose={closePolicy} />
          </View>
        ) : (
          // Scrolls when the keyboard leaves too little room; taps reach the
          // fields without closing the keyboard first.
          <ScrollView
            contentContainerStyle={mStyle.scrollCentered}
            keyboardShouldPersistTaps="handled">
            <View style={mStyle.modalView}>
              <LanguageSettings />
              <BonusScoreSettings style={{marginTop: 20}} />
              <Pressable
                testID="openPrivacyPolicy"
                accessibilityRole="button"
                onPress={() => setPolicyVisible(true)}
                style={styles.policyButton}>
                <Text
                  style={[
                    styles.policyButtonText,
                    SharedStyle(isDarkMode).onContainer,
                  ]}>
                  {t('settings.privacyPolicy.open')}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  policy: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  policyButton: {minHeight: 48, marginTop: 12, justifyContent: 'center'},
  policyButtonText: {fontSize: 16, textDecorationLine: 'underline'},
});
