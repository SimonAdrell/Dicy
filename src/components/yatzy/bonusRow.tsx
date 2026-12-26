import {StyleSheet, Text, View} from 'react-native';
import {gameHelperType} from '@helpers/Game/gameHelperType';
import {sortPlayerScoresByPlayersOrder} from '@helpers/Player/PlayerHelper';
import {useRowHeight, yatzyStyle} from '@styles/yatzyStyle/yatzyStyle';
import {useTranslation} from 'react-i18next';

type rowProps = Readonly<{
  backgroundColor: string;
  GameHelper: gameHelperType;
}>;

/**
 * Shows the bonus once it is earned and, until then, how many upper-section
 * points are still missing, so the two states do not differ by colour alone.
 */
export default function BonusRow({backgroundColor, GameHelper}: rowProps) {
  const {t} = useTranslation();
  const rowHeight = useRowHeight();
  const game = GameHelper.getGame();
  const playersScore = GameHelper.scoreHandler().getPlayersUpperScore();
  const sorted = [...playersScore].sort(sortPlayerScoresByPlayersOrder);

  return (
    <View
      style={[
        yatzyStyle.row,
        styles.row,
        {height: rowHeight, backgroundColor},
      ]}>
      <View style={yatzyStyle.headCell}>
        <Text style={yatzyStyle.head} numberOfLines={1}>
          {t('yatzyScreen.bonus')}
        </Text>
      </View>
      {sorted.map(element => {
        const missing = game.bonusLimit - element.score;
        const earned = missing <= 0;
        return (
          <View
            style={[yatzyStyle.cell, earned && styles.earnedCell]}
            key={element.player.playerId}
            testID="bonusCell"
            accessible={true}
            accessibilityLabel={
              earned
                ? t('yatzyScreen.bonusEarnedLabel', {
                    player: element.player.name,
                    bonus: game.bonusScore,
                  })
                : t('yatzyScreen.bonusMissingLabel', {
                    player: element.player.name,
                    missing,
                  })
            }>
            <Text
              style={[
                yatzyStyle.text,
                earned ? styles.earned : styles.missing,
              ]}>
              {earned ? `+${game.bonusScore}` : `−${missing}`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {borderBottomWidth: 1},
  earnedCell: {backgroundColor: '#CCD5AE'},
  earned: {fontWeight: 'bold', color: '#063b35'},
  missing: {color: '#5b6b67'},
});
