import {
  buildMonth,
  dateKey,
  dayDisabled,
  sameDay,
  shiftMonth,
} from '../../design-system/components/calendarMath';

describe('calendar', () => {
  it('builds full weeks and moves a month', () => {
    const cells = buildMonth(2026, 11);
    expect(cells.length % 7).toBe(0);
    expect(cells[0]?.date.getDay()).toBe(0);
    const first = cells.find(cell => cell.inMonth);
    expect(first?.date.getDate()).toBe(1);
    expect(first?.date.getMonth()).toBe(11);
    expect(cells.filter(cell => cell.inMonth)).toHaveLength(31);
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({
      year: 2027,
      month: 0,
    });
  });

  it('compares days and honors a range', () => {
    const day = new Date(2026, 11, 8, 15, 30);
    expect(sameDay(day, new Date(2026, 11, 8, 1))).toBe(true);
    expect(dateKey(day)).toBe('2026-12-08');
    expect(dayDisabled(day, new Date(2026, 11, 9))).toBe(true);
    expect(dayDisabled(day, undefined, new Date(2026, 11, 7))).toBe(true);
    expect(
      dayDisabled(day, new Date(2026, 11, 1), new Date(2026, 11, 31)),
    ).toBe(false);
  });
});
