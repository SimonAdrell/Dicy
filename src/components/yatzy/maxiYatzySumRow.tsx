import {Text, View} from 'react-native';
import {gameHelperType} from '@helpers/Game/gameHelperType';
import {sortPlayerScoresByPlayersOrder} from '@helpers/Player/PlayerHelper';
import {useRowHeight, yatzyStyle} from '@styles/yatzyStyle/yatzyStyle';
import {useTranslation} from 'react-i18next';
type rowProps = Readonly<{
  backgroundColor: string;
  GameHelper: gameHelperType;
}>;
export default function SumRow({backgroundColor, GameHelper}: rowProps) {
  const {t} = useTranslation();
  const rowHeight = useRowHeight();
  const playersScore = GameHelper.scoreHandler().getPlayersUpperScore();
  const label = t('yatzyScreen.sum');
  return (
    <View style={[yatzyStyle.summaryRow, {height: rowHeight, backgroundColor}]}>
      <View style={yatzyStyle.headCell}>
        <Text style={yatzyStyle.headStrong} numberOfLines={1}>
          {label}
        </Text>
      </View>
      {[...playersScore].sort(sortPlayerScoresByPlayersOrder).map(element => {
        const value = element.score.toLocaleString();
        return (
          <View
            style={yatzyStyle.cell}
            key={element.player.playerId}
            accessible={true}
            accessibilityLabel={t('yatzyScreen.cellLabel', {
              player: element.player.name,
              category: label,
              value,
            })}>
            <Text style={[yatzyStyle.text, styles.value]}>{value}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = {value: {fontWeight: 'bold', color: '#000'}} as const;
