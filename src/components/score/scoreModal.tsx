import {
  ScrollView,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import Modal from 'react-native-modal';
import React, {useRef, useMemo, useState, useCallback} from 'react';
import {gameHelperType} from '@helpers/Game/gameHelperType';
import {ScoreModalPlayer} from './playerScoreRow';
import LottieView from 'lottie-react-native';
import {useTranslation} from 'react-i18next';
import {modalStyle, SharedStyle} from '@styles/sharedStyle';
import NextButton from '@components/shared/button';
export type playersScoreModalProps = Readonly<{
  GameHelper: gameHelperType;
  visible: boolean;
  /** The sheet is full: there is a winner to celebrate. */
  finished?: boolean;
  /** Shown as a "New game" button when given. */
  onNewGame?: () => void;
  onExit: () => void;
}>;

export function PlayersScoreModal(options: playersScoreModalProps) {
  const {t} = useTranslation();
  const hasExited = useRef(false);
  const [animate, setAnimate] = useState<boolean>(true);

  const exitModal = useCallback(() => {
    if (hasExited.current) {
      return;
    }
    hasExited.current = true;
    options.onExit();
    setAnimate(true);
  }, [options]);
  const playersTotalScore = useMemo(
    () =>
      options.visible
        ? options.GameHelper.getPlayers()
            ?.slice()
            .sort((a, b) => b.currentScore - a.currentScore)
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options.visible],
  );
  const confettiRef = useRef<LottieView>(null);

  const onShow = useCallback(() => {
    hasExited.current = false;
    confettiRef.current?.play(0);
  }, []);
  // Mid-game this is only the standings: no confetti until there is a winner.
  const celebrates = options.finished !== false;
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const mStyle = modalStyle(isDarkMode);
  const sStyle = SharedStyle(isDarkMode);
  // With many players the list is taller than the screen: let it scroll so
  // the first place and the close button stay reachable.
  const listMaxHeight = useWindowDimensions().height * 0.6;
  return (
    <View>
      <Modal
        style={mStyle.modal}
        isVisible={options.visible}
        onBackdropPress={exitModal}
        onBackButtonPress={exitModal}
        onModalWillHide={exitModal}
        onShow={onShow}>
        <View style={mStyle.centeredView}>
          {animate && celebrates && (
            <View
              style={{
                pointerEvents: 'none',
                height: '100%',
                width: '100%',
                position: 'absolute',
                zIndex: 1,
              }}>
              <LottieView
                ref={confettiRef}
                source={require('../../../assets/confetti.json')}
                autoPlay={false}
                loop={false}
                style={mStyle.lottie}
                resizeMode="cover"
                onAnimationFinish={() => {
                  setAnimate(false);
                }}
              />
            </View>
          )}

          <View style={mStyle.modalView}>
            <ScrollView
              style={{maxHeight: listMaxHeight, flexGrow: 0, marginBottom: 15}}
              contentContainerStyle={{alignItems: 'center'}}>
              {playersTotalScore?.map(element => {
                // Players on the same score share a place.
                const place =
                  1 +
                  playersTotalScore.filter(
                    p => p.currentScore > element.currentScore,
                  ).length;
                const isWinner = place === 1;
                return (
                  <ScoreModalPlayer
                    key={element.playerId.toString()}
                    place={place}
                    player={element}
                    accessible={true}
                    accessibilityLabel={t('yatzyScreen.placeLabel', {
                      place,
                      player: element.name,
                      score: element.currentScore,
                    })}
                    style={[
                      mStyle.playerRow,
                      isWinner
                        ? {backgroundColor: '#FFC700'}
                        : sStyle.itemBackground,
                    ]}
                  />
                );
              })}
            </ScrollView>
            {options.onNewGame && (
              <NextButton
                text={t('yatzyScreen.newGame')}
                onPress={options.onNewGame}
              />
            )}
            <NextButton text={t('yatzyScreen.close')} onPress={exitModal} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
