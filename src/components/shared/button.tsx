import {Text, TouchableOpacity, useColorScheme} from 'react-native';
import styles from './button.style';

type ButtonProps = Readonly<{
  text: string;
  onPress: () => void;
}>;

export default function NextButton(options: ButtonProps) {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const style = styles(isDarkMode);
  return (
    <TouchableOpacity accessibilityRole="button" onPress={options.onPress}>
      <Text style={style.buttonText}>{options.text}</Text>
    </TouchableOpacity>
  );
}
