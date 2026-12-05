import {StyleSheet, Text, View} from 'react-native';
import {PlayerDto} from '@components/players/playerObject';
import {sortPlayersByOrder} from '@helpers/Player/PlayerHelper';
import {yatzyStyle} from '@styles/yatzyStyle/yatzyStyle';
import {useTranslation} from 'react-i18next';

type rowProps = Readonly<{
  backgroundColor: string;
  players: PlayerDto[];
}>;

/** Every player's running total, bonus included. */
export default function TotalRow({backgroundColor, players}: rowProps) {
  const {t} = useTranslation();
  const label = t('yatzyScreen.total');
  return (
    <View style={[yatzyStyle.summaryRow, {backgroundColor}]}>
      <View style={yatzyStyle.headCell}>
        <Text style={yatzyStyle.headStrong} numberOfLines={1}>
          {label}
        </Text>
      </View>
      {[...players].sort(sortPlayersByOrder).map(player => {
        const value = player.currentScore.toLocaleString();
        return (
          <View
            style={yatzyStyle.cell}
            key={player.playerId}
            testID="totalCell"
            accessible={true}
            accessibilityLabel={t('yatzyScreen.cellLabel', {
              player: player.name,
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

const styles = StyleSheet.create({
  value: {fontWeight: 'bold', color: '#000'},
});
