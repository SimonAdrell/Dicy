import {
  AccessibilityInfo,
  ScrollView,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import React, {useState} from 'react';
import {Avatar} from '../players/PlayerAvatar';
import {PlayerDto} from '../players/playerObject';
import Modal from 'react-native-modal';
import {PlayerScore} from '@helpers/Game/PlayerScore';
import {categoryLabelKey, GameScore} from '@helpers/Game/GameScore';
import {gameType} from '@helpers/Game/gameType';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';
import {useTranslation} from 'react-i18next';
import NextButton from '@components/shared/button';

export type scoreModalProps = Readonly<{
  scoreToBeUpdated: GameScore | undefined;
  /** Lets the Maxi Yatzy row be named correctly. */
  gameType?: gameType;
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
    // Typing a score into a crossed-out cell means the cell counts again.
    if (/[1-9]/.test(text)) {
      setIsRemoved(false);
    }
  };
  // Taken from the cell itself so the name and picture are there from the
  // first frame; the stored player list only adds a newer picture.
  const cellPlayer = options.playerScore?.player;
  const player = getPlayer(cellPlayer?.playerId) ?? cellPlayer;
  const inputRef = React.useRef<React.ComponentRef<typeof TextInput> | null>(
    null,
  );
  const [modalShown, setModalShown] = useState(false);
  const hasExited = React.useRef(false);

  function clearModal() {
    setIsRemoved(false);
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

  const categoryName = options.scoreToBeUpdated
    ? t(categoryLabelKey(options.scoreToBeUpdated.id, options.gameType))
    : '';
  const max = options.scoreToBeUpdated?.topScore;
  const maxLabel = t('yatzyScreen.max', {max});

  // An empty field means "no score" and 0 means the category is crossed
  // out, as on paper. Anything else must be a whole number no higher than
  // the category allows.
  function parseScore(): {
    score: number | undefined;
    valid: boolean;
    zero: boolean;
  } {
    const text = scoreString.trim();
    if (text === '' || /^0+$/.test(text)) {
      return {score: undefined, valid: true, zero: text !== ''};
    }
    const score = Number(text);
    return {
      score,
      valid: /^\d+$/.test(text) && score <= (max ?? Infinity),
      zero: false,
    };
  }

  const onSave = () => {
    if (options.playerScore === undefined) {
      exitModal(undefined, options.scoreToBeUpdated);
      return;
    }
    const {score, valid, zero} = parseScore();
    const crossedOut = Boolean(isRemoved) || zero;
    // A crossed-out cell keeps no score, so what was typed does not matter.
    if (!valid && !crossedOut) {
      setInvalidScore(true);
      AccessibilityInfo.announceForAccessibility(
        t('yatzyScreen.scoreTooHigh', {max}),
      );
      return;
    }
    const playerScore: PlayerScore = {
      isRemoved: crossedOut,
      score: crossedOut ? undefined : score,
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
  return (
    <View>
      <Modal
        style={mstyle.modal}
        isVisible={options.visible}
        avoidKeyboard={true}
        onBackdropPress={() => exitModal(undefined, options.scoreToBeUpdated)}
        onBackButtonPress={() => exitModal(undefined, options.scoreToBeUpdated)}
        onModalShow={onModalShow}
        onModalWillHide={onModalWillHide}>
        {/* With the keyboard up the dialog may not fit: it scrolls, and a tap
            on Save works without closing the keyboard first. */}
        <ScrollView
          testID="scoreModalScroll"
          contentContainerStyle={mstyle.scrollCentered}
          keyboardShouldPersistTaps="handled">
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
                  maxLength={3}
                  selectTextOnFocus={true}
                  accessibilityLabel={`${categoryName}, ${maxLabel}`}
                  style={mstyle.textInput}
                />
              )}
              {!modalShown && (
                <TextInput
                  testID="scoreInput"
                  keyboardType="number-pad"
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
        </ScrollView>
      </Modal>
    </View>
  );
}
