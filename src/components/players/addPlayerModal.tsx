import {Text, TextInput, useColorScheme, View} from 'react-native';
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
}>;

export function AddUserModal({
  visible,
  onSubmit,
  onBackdropPress,
}: AddUserModalProps) {
  const {t} = useTranslation();
  const [playerName, setPlayerName] = React.useState<string>('');
  const [playerImage, setPlayerImage] = React.useState<string>('');
  const onSavePress = () => {
    onSubmit(playerName.trim(), playerImage);
    setPlayerName('');
    setPlayerImage('');
  };
  const onAvatarChange = (image: takenImage) => {
    setPlayerImage(image.path);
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
        onBackdropPress={onBackdropPress}
        onBackButtonPress={onBackdropPress}>
        <View style={mstyle.centeredView}>
          <View style={mstyle.modalView}>
            <Text style={mstyle.modalText}>{t('player.addPlayerHeader')}</Text>
            <View style={mstyle.modalText}>
              {/* The modal content unmounts while hidden, so hand the kept
                  picture back or the preview and what gets saved disagree. */}
              <AvatarCreation
                onChange={onAvatarChange}
                source={playerImage ? {uri: playerImage} : undefined}
              />
            </View>
            <View style={mstyle.formView}>
              <TextInput
                placeholder={t('player.addNewPlayerPlaceHolder')}
                value={playerName}
                autoFocus={true}
                onChangeText={setPlayerName}
                testID="App.username"
                style={mstyle.textInput}
              />
            </View>
            <View style={mstyle.saveView}>
              <NextButton
                onPress={onSavePress}
                text={t('player.addNewPlayerSaveButton')}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
