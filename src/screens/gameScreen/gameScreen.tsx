import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../../../App';
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  getBonusLimit,
  hasAnyScore,
  isSheetComplete,
} from '@helpers/Game/gameHelper';
import {categoryCount, diceCount} from '@helpers/Game/gameRules';
import {
  bonusLimitKey,
  bonusScoreStorage,
} from '@helpers/Storage/bonus/bonusScoreStorage';
import {useEffect, useState} from 'react';
import {newGameFor, sortPlayersByOrder} from '@helpers/Player/PlayerHelper';
import {gameType} from '@helpers/Game/gameType';
import {useGame} from '@helpers/Game/gameContext';
import GameTypeItem from '@components/game/gameTypeItem';
import styles from './gameScreen.styles';
import {useTranslation} from 'react-i18next';
import SettingsIcon from '@components/settings/settingsIcon';
import {SharedStyle} from '@styles/sharedStyle';
import DieFace from '@components/shared/DieFace';

type Props = NativeStackScreenProps<RootStackParamList, 'GamePicker'>;

const readBonusLimits = (): Record<gameType, number> => ({
  [gameType.maxiYatzy]: getBonusLimit(gameType.maxiYatzy),
  [gameType.yatzy]: getBonusLimit(gameType.yatzy),
});

const GameScreen = ({navigation}: Props) => {
  const {t} = useTranslation();
  const {game, setGame} = useGame();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const sStyle = SharedStyle(isDarkMode);

  // The cards show the bonus limit from the settings, which can change
  // while this screen is open.
  const [bonusLimits, setBonusLimits] = useState(() => readBonusLimits());
  useEffect(() => {
    const listener = bonusScoreStorage(
      bonusLimitKey(gameType.yatzy),
    ).addListener(key => {
      if (key.startsWith('bonusLimit_')) {
        setBonusLimits(readBonusLimits());
      }
    });
    return () => listener.remove();
  }, []);

  // A game with scores on its sheet can be picked up again, also after the
  // app has been closed.
  const canResume = Boolean(game?.players?.length) && hasAnyScore(game);

  const startNewGame = (type: gameType) => {
    // The same people usually play again; the next screen can change them.
    setGame(newGameFor(type, game?.players));
    navigation.navigate('PlayerPicker');
  };

  const save = (type: gameType) => {
    // A finished sheet has nothing left to lose.
    if (!canResume || isSheetComplete(game)) {
      startNewGame(type);
      return;
    }
    // Starting over throws the sheet in progress away, so ask first.
    Alert.alert(t('gameScreen.replaceTitle'), t('gameScreen.replaceMessage'), [
      {text: t('gameScreen.cancel'), style: 'cancel'},
      {
        text: t('gameScreen.replaceConfirm'),
        style: 'destructive',
        onPress: () => startNewGame(type),
      },
    ]);
  };

  const gameName = (type: gameType) =>
    type === gameType.yatzy
      ? t('gameType.yatzy.name')
      : t('gameType.maxiYatzy.name');

  const playerNames = [...(game?.players ?? [])]
    .sort(sortPlayersByOrder)
    .map(player => player.name)
    .join(', ');

  return (
    <SafeAreaView style={[styles.container, sStyle.containerBackground]}>
      <View style={styles.wrapperContainer}>
        <View style={styles.languageContainer}>
          <SettingsIcon />
        </View>

        <View style={styles.brandingHeader}>
          <View style={styles.brandingRow}>
            <DieFace pips={5} size={42} tone="light" />
            <DieFace pips={3} size={42} tone="dark" />
            <Text style={[styles.brandingTitle, sStyle.onContainer]}>Dicy</Text>
          </View>
          <Text style={[styles.brandingSubtitle, sStyle.onContainerMuted]}>
            {t('gameScreen.tagLine')}
          </Text>
        </View>

        <View style={styles.playersWrapper}>
          <Text style={[styles.sectionLabel, sStyle.onContainerMuted]}>
            {t('gameScreen.chooseGame')}
          </Text>
          <ScrollView style={styles.gameTypesWrapper}>
            {canResume && game && (
              <TouchableOpacity
                testID="continueGame"
                accessibilityRole="button"
                activeOpacity={0.82}
                style={styles.continueCard}
                onPress={() => navigation.navigate('Yatzy')}>
                <View style={styles.continueTextBlock}>
                  <Text style={styles.continueTitle}>
                    {t('gameScreen.continueGame')}
                  </Text>
                  <Text style={styles.continueSubtitle} numberOfLines={2}>
                    {[gameName(game.gameType), playerNames].join(' · ')}
                  </Text>
                </View>
                <Text style={styles.continueChevron}>›</Text>
              </TouchableOpacity>
            )}
            {[gameType.maxiYatzy, gameType.yatzy].map(type => (
              <GameTypeItem
                key={type}
                pips={diceCount(type)}
                categories={categoryCount(type)}
                bonusLimit={bonusLimits[type]}
                onSelected={() => save(type)}
                gameName={gameName(type)}
                gameTagLine={t(`gameType.${type}.tagLine`)}
              />
            ))}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default GameScreen;
