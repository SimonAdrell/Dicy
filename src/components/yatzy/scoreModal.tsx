import {Switch, Text, TextInput, useColorScheme, View} from 'react-native';
import React, {useState} from 'react';
import {Avatar} from '../players/PlayerAvatar';
import {PlayerDto} from '../players/playerObject';
import Modal from 'react-native-modal';
import {PlayerScore} from '@helpers/Game/PlayerScore';
import {categoryLabelKey, GameScore} from '@helpers/Game/GameScore';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';
import {useTranslation} from 'react-i18next';
import NextButton from '@components/shared/button';

export type scoreModalProps = Readonly<{
  scoreToBeUpdated: GameScore | undefined;
  playerScore: PlayerScore | undefined;
  visible: boolean;
  players: PlayerDto[];
  hideModal: () => void;
  onExit: (
    playerScore: PlayerScore | undefined,
    scoreToBeUpdated: GameScore | undefined,
  ) => void;
}>;

export function AddScoreModal(options: scoreModalProps) {
  const {t} = useTranslation();
  const [isRemoved, setIsRemoved] = useState(options.playerScore?.isRemoved);
  const toggleSwitch = () => setIsRemoved(previousState => !previousState);
  const [scoreString, setScoreString] = useState<string>('');
  const [invalidScore, setInvalidScore] = useState(false);
  const onScoreChange = (text: string) => {
    setScoreString(text);
    setInvalidScore(false);
  };
  const [player, setPlayer] = useState<PlayerDto | undefined>(
    getPlayer(options.playerScore?.player.playerId),
  );
  const inputRef = React.useRef<React.ComponentRef<typeof TextInput> | null>(
    null,
  );
  const [modalShown, setModalShown] = useState(false);
  const hasExited = React.useRef(false);

  function clearModal() {
    setIsRemoved(false);
    setPlayer(undefined);
    setScoreString('');
    setInvalidScore(false);
  }

  function exitModal(
    playerScore: PlayerScore | undefined,
    scoreToBeUpdated: GameScore | undefined,
  ) {
    if (hasExited.current) {
      return;
    }
    hasExited.current = true;
    options.onExit(playerScore, scoreToBeUpdated);
    clearModal();
    options.hideModal();
    setModalShown(false);
  }

  // An empty field (or 0) means "no score". Anything else must be a whole
  // number no higher than the category allows.
  function parseScore(): {score: number | undefined; valid: boolean} {
    const text = scoreString.trim();
    if (text === '' || /^0+$/.test(text)) {
      return {score: undefined, valid: true};
    }
    const max = options.scoreToBeUpdated?.topScore ?? Infinity;
    const score = Number(text);
    return {score, valid: /^\d+$/.test(text) && score <= max};
  }

  const onSave = () => {
    if (options.playerScore === undefined) {
      exitModal(undefined, options.scoreToBeUpdated);
      return;
    }
    const {score, valid} = parseScore();
    // A crossed-out cell keeps no score, so what was typed does not matter.
    if (!valid && !isRemoved) {
      setInvalidScore(true);
      return;
    }
    const playerScore: PlayerScore = {
      isRemoved: isRemoved,
      score: valid ? score : undefined,
      player: options.playerScore?.player,
    };
    const isChanged = checkIfPlayerScoreIsChanged(playerScore);
    if (isChanged) {
      exitModal(playerScore, options.scoreToBeUpdated);
    } else {
      exitModal(undefined, options.scoreToBeUpdated);
    }
  };

  function checkIfPlayerScoreIsChanged(playerScore: PlayerScore) {
    let isChanged = false;
    if (options.playerScore?.isRemoved !== playerScore.isRemoved) {
      isChanged = true;
    }
    if (options.playerScore?.score !== playerScore.score) {
      isChanged = true;
    }
    return isChanged;
  }

  function getPlayer(playerId: number | undefined): PlayerDto | undefined {
    if (playerId === undefined) {
      return undefined;
    }
    return options.players.find(p => p.playerId === playerId);
  }

  const onModalShow = () => {
    hasExited.current = false;
    setModalShown(true);
    setPlayer(getPlayer(options.playerScore?.player.playerId));
    if (options.playerScore?.score) {
      setScoreString(String(options.playerScore.score));
    }
    setIsRemoved(options.playerScore?.isRemoved);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const onModalWillHide = () => exitModal(undefined, options.scoreToBeUpdated);

  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const mstyle = modalStyle(isDarkMode);
  const sStyle = SharedStyle(isDarkMode);
  const categoryName = options.scoreToBeUpdated
    ? t(categoryLabelKey(options.scoreToBeUpdated.id))
    : '';
  const max = options.scoreToBeUpdated?.topScore;
  const maxLabel = t('yatzyScreen.max', {max});

  return (
    <View>
      <Modal
        style={mstyle.modal}
        isVisible={options.visible}
        onBackdropPress={() => exitModal(undefined, options.scoreToBeUpdated)}
        onBackButtonPress={() => exitModal(undefined, options.scoreToBeUpdated)}
        onModalShow={onModalShow}
        onModalWillHide={onModalWillHide}>
        <View style={mstyle.centeredView}>
          <View style={mstyle.modalView}>
            <View style={mstyle.modalText}>
              <Avatar
                src={player === undefined ? undefined : player.imageUrl}
                imageHeight={72}
              />
              <Text style={[sStyle.onContainer, {fontSize: 14, marginTop: 4}]}>
                {player?.name}
              </Text>
            </View>

            <Text
              style={[
                mstyle.modalText,
                isRemoved ? {textDecorationLine: 'line-through'} : {},
              ]}>
              {categoryName}
            </Text>
            {invalidScore ? (
              <Text
                testID="scoreError"
                accessibilityLiveRegion="polite"
                style={mstyle.errorText}>
                {t('yatzyScreen.scoreTooHigh', {max})}
              </Text>
            ) : (
              <Text style={mstyle.tinyModalText}>{maxLabel}</Text>
            )}
            <View style={mstyle.formView}>
              {modalShown && (
                <TextInput
                  testID="scoreInput"
                  autoFocus={true}
                  ref={inputRef}
                  value={scoreString}
                  onChangeText={onScoreChange}
                  keyboardType="number-pad"
                  accessibilityLabel={`${categoryName}, ${maxLabel}`}
                  style={mstyle.textInput}
                />
              )}
              {!modalShown && (
                <TextInput
                  testID="scoreInput"
                  style={mstyle.textInput}
                  onChangeText={onScoreChange}
                />
              )}
            </View>
            <View style={mstyle.formView}>
              <Switch
                testID="crossOutSwitch"
                accessibilityLabel={t('yatzyScreen.crossOut')}
                ios_backgroundColor="#3e3e3e"
                onValueChange={toggleSwitch}
                value={isRemoved}
                style={{transform: [{scaleX: 1.6}, {scaleY: 1.6}]}}
              />
              <Text style={[mstyle.tinyModalText, {margin: 6}]}>
                {t('yatzyScreen.crossOut')}
              </Text>
            </View>

            <View style={mstyle.saveView}>
              <NextButton onPress={onSave} text={t('yatzyScreen.savePoints')} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
