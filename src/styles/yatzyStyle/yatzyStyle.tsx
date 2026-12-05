import {StyleSheet} from 'react-native';

/** Width of the category column, wide enough for "Three of a kind". */
export const LABEL_WIDTH = 120;
/** Rows are tall enough to tap without hitting the row above or below. */
export const ROW_HEIGHT = 40;
/** Below this a column is too narrow to tap or to show three digits. */
export const MIN_CELL_WIDTH = 44;

const yatzyStyle = StyleSheet.create({
  row: {height: ROW_HEIGHT, flexDirection: 'row'},
  summaryRow: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderTopWidth: 1,
  },
  headCell: {
    width: LABEL_WIDTH,
    paddingHorizontal: 5,
    justifyContent: 'center',
  },
  head: {color: '#000'},
  headStrong: {color: '#000', fontWeight: 'bold'},
  text: {textAlign: 'center'},
  cell: {
    flex: 1,
    borderLeftWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export {yatzyStyle};
