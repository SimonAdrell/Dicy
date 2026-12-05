import {StyleSheet} from 'react-native';

export default StyleSheet.create({
  container: {
    flex: 1,
  },
  wrapperContainer: {
    flex: 1,
    flexDirection: 'column',
    width: '100%',
  },
  languageContainer: {
    padding: 20,
    flex: 0,
    alignItems: 'flex-end',
  },
  brandingHeader: {
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  brandingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  brandingTitle: {
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1,
    marginLeft: 10,
  },
  brandingSubtitle: {
    fontSize: 15,
    lineHeight: 21,
    maxWidth: 280,
    marginTop: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 12,
    paddingLeft: 4,
  },
  playersWrapper: {
    paddingHorizontal: 20,
    flex: 1,
  },
  gameTypesWrapper: {
    flex: 1,
    flexDirection: 'column',
  },
  // Same light card as the game types, marked out with the accent colour.
  // #063b35 on #e8fefa is 11.86:1.
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8fefa',
    borderColor: '#FFC700',
    borderWidth: 2,
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
  },
  continueTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  continueTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#063b35',
  },
  continueSubtitle: {
    fontSize: 14,
    color: '#063b35',
    marginTop: 2,
  },
  continueChevron: {
    fontSize: 28,
    lineHeight: 32,
    color: '#063b35',
    paddingLeft: 4,
  },
});
