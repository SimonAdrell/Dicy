import {StyleSheet} from 'react-native';

export default StyleSheet.create({
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  languageRow: {flexDirection: 'row', gap: 10, width: 300},
  languageOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  flag: {height: 32, width: 32},
  languageName: {fontSize: 16, fontWeight: 'bold'},
  gameNameText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});
