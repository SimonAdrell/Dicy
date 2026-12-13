import {TouchableOpacity, useColorScheme, View} from 'react-native';
import Icon from '@react-native-vector-icons/material-design-icons/static';
import {SettingsModal} from './settingsModal';
import {useState} from 'react';
import {SharedStyle} from '@styles/sharedStyle';
import {useTranslation} from 'react-i18next';

export default function SettingsIcon() {
  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const {t} = useTranslation();
  const isDarkMode = useColorScheme() === 'dark';
  const sStyle = SharedStyle(isDarkMode);
  return (
    <View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('settings.open')}
        onPress={() => setScoreModalVisible(true)}>
        <Icon name="cog" style={[{fontSize: 32}, sStyle.onContainer]} />
      </TouchableOpacity>
      <View>
        <SettingsModal
          visible={scoreModalVisible}
          onExit={() => setScoreModalVisible(false)}
        />
      </View>
    </View>
  );
}
