import {useColorScheme, View} from 'react-native';
import Modal from 'react-native-modal';
import {modalStyle} from '@styles/sharedStyle';
import {LanguageSettings} from '@components/settings/languageSettings';
import {BonusScoreSettings} from '@components/settings/bonusScoreSettings';

type SettingsModalOptions = Readonly<{
  visible: boolean;
  onExit: () => void;
}>;

export function SettingsModal(options: SettingsModalOptions) {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const exitModal = () => {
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
        onBackdropPress={exitModal}
        onBackButtonPress={exitModal}>
        <View style={mStyle.centeredView}>
          <View style={mStyle.modalView}>
            <LanguageSettings />
            <BonusScoreSettings style={{marginTop: 20}} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
