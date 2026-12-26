import {createContext, useContext} from 'react';
import {StyleSheet} from 'react-native';

/** Width of the category column, wide enough for "Three of a kind". */
export const LABEL_WIDTH = 120;
/** Rows are tall enough to tap without hitting the row above or below. */
export const ROW_HEIGHT = 40;
/** Rows shrink down to this so the whole sheet fits on the screen. */
export const MIN_ROW_HEIGHT = 30;

/** Height of a sheet row; the sheet sets it to what fits the screen. */
export const RowHeightContext = createContext(ROW_HEIGHT);
export const useRowHeight = () => useContext(RowHeightContext);

/**
 * The tallest row height (between MIN_ROW_HEIGHT and ROW_HEIGHT) that fits
 * `rows` rows and `fixed` other points into `available` points.
 */
export const fittingRowHeight = (
  available: number,
  fixed: number,
  rows: number,
): number => {
  if (available <= 0 || rows <= 0) {
    return ROW_HEIGHT;
  }
  const height = Math.floor((available - fixed) / rows);
  return Math.max(MIN_ROW_HEIGHT, Math.min(ROW_HEIGHT, height));
};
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
