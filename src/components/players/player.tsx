import {
  Alert,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ViewProps,
  useColorScheme,
} from 'react-native';
import {PlayerDto} from './playerObject';
import {Avatar} from './PlayerAvatar';
import playerStorageHandler from '@helpers/Storage/player/playerHandler';
import {useGame} from '@helpers/Game/gameContext';
import {playerHasScore} from '@helpers/Game/gameHelper';
import {
  removePlayerFromGame,
  togglePlayerInGame,
  updatePlayer,
} from '@helpers/Player/PlayerHelper';
import Icon from '@react-native-vector-icons/material-design-icons/static';
import {AddUserModal} from './addPlayerModal';
import {useState} from 'react';
import {ConfirmDialog} from 'react-native-simple-dialogs';
import {useTranslation} from 'react-i18next';
import {SharedStyle} from '@styles/sharedStyle';
type PlayerProps = Readonly<
  ViewProps & {
    playerDto: PlayerDto;
  }
>;

export default function Player(props: PlayerProps) {
  const playerHandler = playerStorageHandler();
  const {t} = useTranslation();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const {game, setGame} = useGame();
  // Selection and order come from the game, so they cannot drift from it.
  const playerInGame = game?.players?.find(
    p => p.playerId === props.playerDto.playerId,
  );
  const playerIsActiveGaming = playerInGame !== undefined;
  const [confirmDialogVisible, setConfirmDialogVisible] =
    useState<boolean>(false);
  const [editVisible, setEditVisible] = useState(false);

  const saveEdit = (name: string, imageUrl: string) => {
    setEditVisible(false);
    updatePlayer(
      {playerId: props.playerDto.playerId, name, imageUrl},
      game,
      setGame,
    );
  };

  const hasScore = playerHasScore(game, props.playerDto.playerId);

  const togglePlayerToGame = () => {
    if (!hasScore) {
      setGame(togglePlayerInGame(game, props.playerDto));
      return;
    }
    // Leaving the game takes the player's column off the sheet, so ask.
    Alert.alert(
      t('player.removeFromGameTitle', {name: props.playerDto.name}),
      t('player.removeFromGameMessage'),
      [
        {text: t('player.cancel'), style: 'cancel'},
        {
          text: t('player.removeFromGameConfirm'),
          style: 'destructive',
          onPress: () => setGame(togglePlayerInGame(game, props.playerDto)),
        },
      ],
    );
  };

  const deletePlayer = () => {
    const players = playerHandler
      .getPlayers()
      .filter(p => p.playerId !== props.playerDto.playerId);
    setConfirmDialogVisible(false);
    // Drop the player from the game too, or they keep a column on the sheet.
    setGame(removePlayerFromGame(game, props.playerDto.playerId));
    playerHandler.savePlayers(players);
  };

  const sStyle = SharedStyle(isDarkMode);

  return (
    <>
      <TouchableOpacity
        style={[
          styles.container,
          sStyle.itemBackground,
          playerIsActiveGaming
            ? {...sStyle.itemSelected, borderColor: '#FFC700', borderWidth: 2}
            : {shadowColor: '#000', opacity: 0.7},
        ]}
        accessibilityRole="button"
        accessibilityLabel={props.playerDto.name}
        accessibilityState={{selected: playerIsActiveGaming}}
        accessibilityHint={t('player.cardHint')}
        onPress={() => {
          togglePlayerToGame();
        }}
        onLongPress={() => {
          setConfirmDialogVisible(true);
        }}>
        <View
          {...props}
          style={{
            flexDirection: 'column',
            alignItems: 'center',
            height: '100%',
          }}>
          <TouchableOpacity
            testID="editPlayer"
            accessibilityRole="button"
            accessibilityLabel={t('player.editPlayer', {
              name: props.playerDto.name,
            })}
            hitSlop={10}
            style={styles.editButton}
            onPress={() => setEditVisible(true)}>
            <Icon name="pencil" style={[styles.editIcon, sStyle.fontColor]} />
          </TouchableOpacity>
          {playerInGame?.order !== undefined && (
            <View style={styles.orderBadge}>
              <Text style={styles.orderBadgeText}>
                {playerInGame.order + 1}
              </Text>
            </View>
          )}
          <View style={{flex: 1, alignContent: 'center', marginLeft: 5}}>
            <Avatar src={props.playerDto.imageUrl} imageHeight={65} />
          </View>
          <View style={{flex: 1, flexDirection: 'column'}}>
            <View
              style={{
                flex: 1,
                padding: 5,
                marginTop: 13,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <Text style={[styles.sectionTitle, sStyle.fontColor]}>
                {props.playerDto.name}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
      <AddUserModal
        visible={editVisible}
        editing={{
          name: props.playerDto.name,
          imageUrl: props.playerDto.imageUrl,
        }}
        onSubmit={saveEdit}
        onBackdropPress={() => setEditVisible(false)}
      />
      {/* A sibling of the card, not a child: touches inside the dialog must
          not reach the card and toggle the player. */}
      <ConfirmDialog
        title={t('player.deletePlayerHeader')}
        message={t(hasScore ? 'player.messageInGame' : 'player.message')}
        visible={confirmDialogVisible}
        onTouchOutside={() => {
          setConfirmDialogVisible(false);
        }}
        positiveButton={{
          title: t('player.positive'),
          onPress: () => deletePlayer(),
        }}
        negativeButton={{
          title: t('player.cancel'),
          onPress: () => setConfirmDialogVisible(false),
        }}
        onRequestClose={() => setConfirmDialogVisible(false)}
        contentInsetAdjustmentBehavior={undefined}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
    paddingBottom: 20,
    margin: 5,
    borderRadius: 18,
    height: 130,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#063b35',
  },
  editButton: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  editIcon: {fontSize: 16, opacity: 0.7},
  orderBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFC700',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  orderBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#063b35',
  },
});
