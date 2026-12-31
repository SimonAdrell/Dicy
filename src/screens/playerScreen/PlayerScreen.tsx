import {
  Alert,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import Icon from '@react-native-vector-icons/material-design-icons/static';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useEffect, useState} from 'react';
import {PlayerDto} from '@components/players/playerObject';
import {RootStackParamList} from '../../../App';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import playerStorageHandler from '@helpers/Storage/player/playerHandler';
import {useGame} from '@helpers/Game/gameContext';
import PlayerList from '@components/players/playerList';
import styles from './PlayerScreen.styles';
import NextButton from '@components/shared/button';
import {useTranslation} from 'react-i18next';
import NewPlayer from '@components/players/newPlayer';
import {SharedStyle} from '@styles/sharedStyle';
import DieFace from '@components/shared/DieFace';
import {gameType} from '@helpers/Game/gameType';

type Props = NativeStackScreenProps<RootStackParamList, 'PlayerPicker'>;

function gamePips(type: gameType | undefined): number {
  return type === gameType.yatzy ? 5 : 6;
}

export default function PlayerScreen({navigation}: Props) {
  const {t} = useTranslation();
  const playerHandler = playerStorageHandler();
  const {game} = useGame();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const sStyle = SharedStyle(isDarkMode);

  const [players, setPlayers] = useState<Array<PlayerDto>>(() =>
    playerHandler.getPlayers(),
  );
  useEffect(() => {
    let listener = playerHandler.setListener((changedKey: string) => {
      if (changedKey === 'players2') {
        setPlayers(playerHandler.getPlayers());
      }
    });
    return () => {
      listener.remove();
    };
    // playerHandler is recreated every render; listing it would cause an infinite loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePlayersToGame = () => {
    if (game?.players?.length) {
      navigation.navigate('Yatzy');
    } else {
      Alert.alert(t('player.missingPlayer'));
    }
  };

  const gameTypeName =
    game?.gameType === gameType.yatzy
      ? t('gameType.yatzy.name')
      : t('gameType.maxiYatzy.name');

  return (
    <SafeAreaView style={[styles.container, sStyle.containerBackground]}>
      <View style={styles.wrapperContainer}>
        <View style={styles.gameHeader}>
          <TouchableOpacity
            testID="playerPickerBack"
            accessibilityRole="button"
            accessibilityLabel={t('navigation.back')}
            hitSlop={8}
            onPress={() => navigation.goBack()}>
            <Icon
              name="chevron-left"
              style={[styles.backIcon, sStyle.onContainer]}
            />
          </TouchableOpacity>
          <DieFace pips={gamePips(game?.gameType)} size={36} tone="light" />
          <View>
            <Text style={[styles.gameHeaderTitle, sStyle.onContainer]}>
              {gameTypeName}
            </Text>
            <Text style={[styles.gameHeaderSubtitle, sStyle.onContainerMuted]}>
              {t('player.pickPlayers')}
            </Text>
          </View>
        </View>

        <View style={styles.playersWrapper}>
          <PlayerList players={players} />
        </View>
        <NewPlayer />
        <NextButton
          text={t('navigation.next')}
          onPress={() => {
            savePlayersToGame();
          }}
        />
      </View>
    </SafeAreaView>
  );
}
