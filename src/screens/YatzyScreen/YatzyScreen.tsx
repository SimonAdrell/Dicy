import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {usePreventRemove} from '@react-navigation/native';
import {Alert, ScrollView, Text, useColorScheme, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {RootStackParamList} from '../../../App';
import {useState} from 'react';
import {PlayerDto} from '@components/players/playerObject';
import {Avatar} from '@components/players/PlayerAvatar';
import Row from '@components/yatzy/row';
import SumRow from '@components/yatzy/maxiYatzySumRow';
import {AddScoreModal} from '@components/yatzy/scoreModal';
import BonusRow from '@components/yatzy/bonusRow';
import playerStorageHandler from '@helpers/Storage/player/playerHandler';
import gameHelper from '@helpers/Game/gameHelper';
import {PlayerScore} from '@helpers/Game/PlayerScore';
import {useGame} from '@helpers/Game/gameContext';
import {GameScore} from '@helpers/Game/GameScore';
import {Game} from '@helpers/Game/Game';
import {PlayersScoreModal} from '@components/score/scoreModal';
import {sortPlayersByOrder} from '@helpers/Player/PlayerHelper';
import styles from './YatzyScreen.styles';
import NextButton from '@components/shared/button';
import {useTranslation} from 'react-i18next';
import {SharedStyle} from '@styles/sharedStyle';
import {useKeepAwake} from '@sayem314/react-native-keep-awake';

type Props = NativeStackScreenProps<RootStackParamList, 'Yatzy'>;

function SectionLabel({label, hint}: Readonly<{label: string; hint?: string}>) {
  return (
    <View style={styles.sectionLabel}>
      <Text style={styles.sectionLabelText}>{label}</Text>
      {hint ? <Text style={styles.sectionLabelHint}>{hint}</Text> : null}
    </View>
  );
}

function hasAnyScore(game: Game | undefined): boolean {
  return [
    ...(game?.upper ?? []),
    ...(game?.middle ?? []),
    ...(game?.lower ?? []),
  ].some(row =>
    row.PlayerScore.some(ps => ps.isRemoved || ps.score !== undefined),
  );
}

export default function YatzyScreen({navigation}: Props) {
  useKeepAwake();
  const {t} = useTranslation();
  const playerHandler = playerStorageHandler();
  const [players] = useState<Array<PlayerDto>>(playerHandler.getPlayers());
  const {game, setGame} = useGame();

  // Leaving the sheet lets the player picker rebuild it, which wipes the
  // scores, so ask first once anything has been entered.
  usePreventRemove(hasAnyScore(game), ({data}) => {
    Alert.alert(t('yatzyScreen.leaveTitle'), t('yatzyScreen.leaveMessage'), [
      {text: t('yatzyScreen.leaveStay'), style: 'cancel'},
      {
        text: t('yatzyScreen.leaveConfirm'),
        style: 'destructive',
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });

  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const [totalVisibility, setTotalVisibility] = useState(false);
  const [currentPlayerScore, setCurrentPlayerScore] = useState<PlayerScore>();
  const [currentGameScore, setCurrentGameScore] = useState<GameScore>();

  const onRowPress = (
    playerScore: PlayerScore,
    scoreToBeUpdated: GameScore,
  ) => {
    setCurrentPlayerScore(playerScore);
    setCurrentGameScore(scoreToBeUpdated);
    setScoreModalVisible(true);
  };

  const gamingHelper = gameHelper(game);

  const updateGame = (
    playerScore: PlayerScore | undefined,
    scoreToBeUpdated: GameScore | undefined,
  ) => {
    setScoreModalVisible(false);
    if (playerScore === undefined) {
      return;
    }
    if (scoreToBeUpdated === undefined) {
      return;
    }
    setGame(
      gamingHelper
        .scoreHandler()
        .updatePlayerScore(scoreToBeUpdated, playerScore),
    );
  };

  const color1 = '#FFF';
  const color2 = '#F1F3F9';

  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const sStyle = SharedStyle(isDarkMode);

  return (
    <SafeAreaView style={[styles.container, sStyle.containerBackground]}>
      <View style={styles.headerRow}>
        <View style={styles.title} />
        {game?.players &&
          [...game.players].sort(sortPlayersByOrder).map(player => (
            <View key={player.playerId} style={styles.player}>
              <Avatar imageHeight={40} src={player.imageUrl} />
              <Text style={[styles.playerName, sStyle.onContainer]}>
                {player.name}
              </Text>
            </View>
          ))}
      </View>

      <ScrollView style={styles.board}>
        <SectionLabel
          label={t('yatzyScreen.upperSection')}
          hint={t('yatzyScreen.bonusAtHint', {limit: game?.bonusLimit ?? 63})}
        />
        {game?.upper?.map((element, index) => (
          <Row
            onPress={onRowPress}
            GameState={element}
            key={element.score.name}
            backgroundColor={index % 2 === 0 ? color1 : color2}
            doneCellStyle={
              index % 2 === 0 ? styles.doneCell1 : styles.doneCell2
            }
            removedCellStyle={
              index % 2 === 0 ? styles.removedCell1 : styles.removedCell2
            }
          />
        ))}
        <SumRow GameHelper={gamingHelper} backgroundColor="#fff8f1" />
        <BonusRow GameHelper={gamingHelper} backgroundColor="#fff8f1" />

        <SectionLabel label={t('yatzyScreen.combinations')} />
        {game?.middle?.map((element, index) => (
          <Row
            onPress={onRowPress}
            GameState={element}
            key={element.score.name}
            backgroundColor={index % 2 === 0 ? color1 : color2}
            doneCellStyle={
              index % 2 === 0 ? styles.doneCell1 : styles.doneCell2
            }
            removedCellStyle={
              index % 2 === 0 ? styles.removedCell1 : styles.removedCell2
            }
          />
        ))}

        <SectionLabel label={t('yatzyScreen.yatzySection')} />
        {game?.lower?.map((element, index) => (
          <Row
            onPress={onRowPress}
            GameState={element}
            key={element.score.name}
            backgroundColor={index % 2 === 0 ? color2 : color1}
            doneCellStyle={
              index % 2 === 0 ? styles.doneCell1 : styles.doneCell2
            }
            removedCellStyle={
              index % 2 === 0 ? styles.removedCell1 : styles.removedCell2
            }
          />
        ))}
      </ScrollView>

      <NextButton
        text={t('yatzyScreen.showWinner')}
        onPress={() => setTotalVisibility(!totalVisibility)}
      />

      <AddScoreModal
        players={players}
        scoreToBeUpdated={currentGameScore}
        playerScore={currentPlayerScore}
        visible={scoreModalVisible}
        onExit={updateGame}
        hideModal={() => setScoreModalVisible(false)}
      />
      <PlayersScoreModal
        GameHelper={gamingHelper}
        visible={totalVisibility}
        onExit={() => setTotalVisibility(false)}
      />
    </SafeAreaView>
  );
}
