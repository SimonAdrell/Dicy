import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {usePreventRemove} from '@react-navigation/native';
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import Icon from '@react-native-vector-icons/material-design-icons/static';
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
import gameHelper, {
  hasAnyScore,
  isSheetComplete,
} from '@helpers/Game/gameHelper';
import {PlayerScore} from '@helpers/Game/PlayerScore';
import {useGame} from '@helpers/Game/gameContext';
import {GameScore} from '@helpers/Game/GameScore';
import {PlayersScoreModal} from '@components/score/scoreModal';
import {newGameFor, sortPlayersByOrder} from '@helpers/Player/PlayerHelper';
import {
  fittingRowHeight,
  LABEL_WIDTH,
  MIN_CELL_WIDTH,
  RowHeightContext,
} from '@styles/yatzyStyle/yatzyStyle';
import styles, {SECTION_LABEL_HEIGHT} from './YatzyScreen.styles';
import NextButton from '@components/shared/button';
import {useTranslation} from 'react-i18next';
import {SharedStyle} from '@styles/sharedStyle';
import {useKeepAwake} from '@sayem314/react-native-keep-awake';

type Props = NativeStackScreenProps<RootStackParamList, 'Yatzy'>;

const SCREEN_PADDING = 10;
/** Upper, combinations and Yatzy section labels. */
const SECTION_COUNT = 3;
/** Sum and bonus rows. */
const SUMMARY_ROWS = 2;
/** Borders around the sum and bonus rows. */
const BORDER_ALLOWANCE = 4;

function SectionLabel({label, hint}: Readonly<{label: string; hint?: string}>) {
  return (
    <View style={styles.sectionLabel}>
      <Text style={styles.sectionLabelText}>{label}</Text>
      {hint ? <Text style={styles.sectionLabelHint}>{hint}</Text> : null}
    </View>
  );
}

export default function YatzyScreen({navigation}: Props) {
  useKeepAwake();
  const {t} = useTranslation();
  const playerHandler = playerStorageHandler();
  const [players] = useState<Array<PlayerDto>>(() =>
    playerHandler.getPlayers(),
  );
  const {game, setGame} = useGame();

  // The game is saved, so nothing is lost by leaving; the question only
  // guards against leaving a game in progress by accident.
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

  const finished = isSheetComplete(game);

  // Same game type and players again, on an empty sheet.
  const startNextGame = () => {
    if (!game) {
      return;
    }
    setTotalVisibility(false);
    setGame(newGameFor(game.gameType, game.players));
  };

  // With many players the columns would get too narrow to tap, so from
  // there on the sheet keeps its column width and scrolls sideways.
  const {width: windowWidth} = useWindowDimensions();
  const sheetMinWidth =
    LABEL_WIDTH + (game?.players?.length ?? 0) * MIN_CELL_WIDTH;
  const scrollsSideways = sheetMinWidth > windowWidth - 2 * SCREEN_PADDING;

  // Every category on screen at once where the rows can shrink that far;
  // otherwise the sheet scrolls.
  const [boardHeight, setBoardHeight] = useState(0);
  const rowCount =
    (game?.upper?.length ?? 0) +
    (game?.middle?.length ?? 0) +
    (game?.lower?.length ?? 0) +
    SUMMARY_ROWS;
  const rowHeight = fittingRowHeight(
    boardHeight,
    SECTION_COUNT * SECTION_LABEL_HEIGHT + BORDER_ALLOWANCE,
    rowCount,
  );

  const color1 = '#FFF';
  const color2 = '#F1F3F9';

  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const sStyle = SharedStyle(isDarkMode);

  const sheet = (
    <>
      <View style={styles.headerRow}>
        <View style={styles.title}>
          <TouchableOpacity
            testID="sheetBack"
            accessibilityRole="button"
            accessibilityLabel={t('navigation.back')}
            hitSlop={8}
            style={styles.backButton}
            onPress={() => navigation.goBack()}>
            <Icon
              name="chevron-left"
              style={[styles.backIcon, sStyle.onContainer]}
            />
          </TouchableOpacity>
        </View>
        {game?.players &&
          [...game.players].sort(sortPlayersByOrder).map(player => (
            <View key={player.playerId} style={styles.player}>
              <Avatar imageHeight={32} src={player.imageUrl} />
              <Text
                style={[styles.playerName, sStyle.onContainer]}
                numberOfLines={1}>
                {player.name}
              </Text>
            </View>
          ))}
      </View>

      <ScrollView
        style={styles.board}
        testID="sheetBoard"
        onLayout={e => setBoardHeight(e.nativeEvent.layout.height)}>
        <SectionLabel
          label={t('yatzyScreen.upperSection')}
          hint={t('yatzyScreen.bonusAtHint', {limit: game?.bonusLimit})}
        />
        {game?.upper?.map((element, index) => (
          <Row
            onPress={onRowPress}
            GameState={element}
            gameType={game.gameType}
            key={element.score.id}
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
            gameType={game.gameType}
            key={element.score.id}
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
            gameType={game.gameType}
            key={element.score.id}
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
    </>
  );

  return (
    <RowHeightContext.Provider value={rowHeight}>
      <SafeAreaView style={[styles.container, sStyle.containerBackground]}>
        {scrollsSideways ? (
          <ScrollView horizontal={true} style={styles.sheetArea}>
            <View style={{width: sheetMinWidth}}>{sheet}</View>
          </ScrollView>
        ) : (
          <View style={styles.sheetArea}>{sheet}</View>
        )}

        <NextButton
          text={t('yatzyScreen.showWinner')}
          onPress={() => setTotalVisibility(!totalVisibility)}
        />

        <AddScoreModal
          players={players}
          scoreToBeUpdated={currentGameScore}
          gameType={game?.gameType}
          playerScore={currentPlayerScore}
          visible={scoreModalVisible}
          onExit={updateGame}
          hideModal={() => setScoreModalVisible(false)}
        />
        <PlayersScoreModal
          GameHelper={gamingHelper}
          visible={totalVisibility}
          finished={finished}
          onNewGame={finished ? startNextGame : undefined}
          onExit={() => setTotalVisibility(false)}
        />
      </SafeAreaView>
    </RowHeightContext.Provider>
  );
}
