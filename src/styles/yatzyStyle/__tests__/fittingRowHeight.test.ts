import {fittingRowHeight, MIN_ROW_HEIGHT, ROW_HEIGHT} from '../yatzyStyle';

describe('fittingRowHeight', () => {
  it('fills the space when the rows fit between the limits', () => {
    expect(fittingRowHeight(22 * 33 + 82, 82, 22)).toBe(33);
  });

  it('never grows past the normal row height', () => {
    expect(fittingRowHeight(5000, 82, 22)).toBe(ROW_HEIGHT);
  });

  it('stops shrinking at the smallest tappable row; the sheet scrolls then', () => {
    expect(fittingRowHeight(300, 82, 22)).toBe(MIN_ROW_HEIGHT);
  });

  it('keeps the normal height before the sheet has been measured', () => {
    expect(fittingRowHeight(0, 82, 22)).toBe(ROW_HEIGHT);
  });
});
