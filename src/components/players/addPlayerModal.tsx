import {
  AccessibilityInfo,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import React from 'react';
import {AvatarCreation} from './PlayerAvatar';
import Modal from 'react-native-modal';
import {takenImage} from '@helpers/Image/takenImage';
import {useTranslation} from 'react-i18next';
import NextButton from '@components/shared/button';
import {modalStyle} from '@styles/sharedStyle';

export type AddUserModalProps = Readonly<{
  visible: boolean;
  onSubmit: (playerName: string, imageUrl: string) => void;
  onBackdropPress: () => void;
  /** Given when an existing player is edited instead of a new one added. */
  editing?: Readonly<{name: string; imageUrl: string}>;
}>;

export function AddUserModal({
  visible,
  onSubmit,
  onBackdropPress,
  editing,
}: AddUserModalProps) {
  const {t} = useTranslation();
  const [playerName, setPlayerName] = React.useState<string>(
    editing?.name ?? '',
  );
  const [playerImage, setPlayerImage] = React.useState<string>(
    editing?.imageUrl ?? '',
  );
  const [nameMissing, setNameMissing] = React.useState(false);
  // Each time the dialog opens: an edit starts from the player as saved, and
  // an error from the last attempt is gone. A new player's draft is kept.
  React.useEffect(() => {
    if (!visible) {
      return;
    }
    setNameMissing(false);
    if (editing) {
      setPlayerName(editing.name);
      setPlayerImage(editing.imageUrl);
    }
    // Only when the dialog opens, not while the player types.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const onNameChange = (name: string) => {
    setPlayerName(name);
    setNameMissing(false);
  };
  const onSavePress = () => {
    const name = playerName.trim();
    if (name === '') {
      setNameMissing(true);
      AccessibilityInfo.announceForAccessibility(t('player.nameRequired'));
      return;
    }
    onSubmit(name, playerImage);
    if (!editing) {
      setPlayerName('');
      setPlayerImage('');
    }
  };
  const onAvatarChange = (image: takenImage) => {
    setPlayerImage(image.uri);
  };
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const mstyle = modalStyle(isDarkMode);
  return (
    <View>
      <Modal
        animationIn="slideInUp"
        style={mstyle.modal}
        isVisible={visible}
        avoidKeyboard={true}
        onBackdropPress={onBackdropPress}
        onBackButtonPress={onBackdropPress}>
        <View style={mstyle.centeredView}>
          <View style={mstyle.modalView}>
            <Text style={mstyle.modalText}>
              {t(
                editing ? 'player.editPlayerHeader' : 'player.addPlayerHeader',
              )}
            </Text>
            <View style={mstyle.modalText}>
              {/* The modal content unmounts while hidden, so hand the kept
                  picture back or the preview and what gets saved disagree. */}
              <AvatarCreation
                onChange={onAvatarChange}
                source={playerImage ? {uri: playerImage} : undefined}
              />
              {/* The avatar is the camera button; say so. */}
              <Text style={mstyle.tinyModalText}>
                {t('player.takePicture')}
              </Text>
            </View>
            <View style={mstyle.formView}>
              <TextInput
                placeholder={t('player.addNewPlayerPlaceHolder')}
                value={playerName}
                autoFocus={true}
                maxLength={20}
                onChangeText={onNameChange}
                testID="App.username"
                accessibilityLabel={t('player.addNewPlayerPlaceHolder')}
                style={mstyle.textInput}
              />
              {nameMissing && (
                <Text
                  testID="nameError"
                  accessibilityLiveRegion="polite"
                  style={mstyle.errorText}>
                  {t('player.nameRequired')}
                </Text>
              )}
            </View>
            <View style={mstyle.saveView}>
              <NextButton
                onPress={onSavePress}
                text={t(
                  editing
                    ? 'player.editPlayerSaveButton'
                    : 'player.addNewPlayerSaveButton',
                )}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
