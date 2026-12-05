import {StyleSheet} from 'react-native';
import {LABEL_WIDTH} from '@styles/yatzyStyle/yatzyStyle';

export default StyleSheet.create({
  container: {flex: 1, paddingTop: 20, padding: 10},
  title: {width: LABEL_WIDTH, justifyContent: 'center'},
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {fontSize: 32},
  sheetArea: {flex: 1},
  player: {
    flex: 1,
    textAlign: 'center',
    alignItems: 'center',
    paddingBottom: 4,
  },
  playerName: {fontSize: 11, fontWeight: '600', marginTop: 4},
  headerRow: {flexDirection: 'row', paddingBottom: 8},
  board: {width: '100%'},
  doneCell1: {backgroundColor: '#CCD5AE'},
  doneCell2: {backgroundColor: '#E9EDC9'},
  removedCell1: {backgroundColor: '#ededed'},
  removedCell2: {backgroundColor: '#d3d3d3'},
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,91,79,0.06)',
  },
  sectionLabelText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: '#063b35',
  },
  sectionLabelHint: {
    fontSize: 10,
    color: '#3d6e68',
    fontFamily: 'monospace',
  },
});
