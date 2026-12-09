export interface CalendarCell {
  date: Date;
  inMonth: boolean;
}

export interface CalendarMonth {
  year: number;
  month: number;
}

export function monthOf(date: Date): CalendarMonth {
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function sameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function shiftMonth(
  cursor: CalendarMonth,
  delta: number,
): CalendarMonth {
  const next = new Date(cursor.year, cursor.month + delta, 1);
  return monthOf(next);
}

export function buildMonth(year: number, month: number): CalendarCell[] {
  const firstWeekday = new Date(year, month, 1).getDay();
  const cells: CalendarCell[] = [];
  for (let index = 0; index < firstWeekday; index += 1) {
    cells.push({
      date: new Date(year, month, 1 - (firstWeekday - index)),
      inMonth: false,
    });
  }
  const days = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= days; day += 1) {
    cells.push({ date: new Date(year, month, day), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const previous = cells[cells.length - 1];
    if (!previous) {
      break;
    }
    const date = new Date(previous.date);
    date.setDate(date.getDate() + 1);
    cells.push({ date, inMonth: false });
  }
  return cells;
}

export function dayDisabled(
  date: Date,
  minDate?: Date,
  maxDate?: Date,
): boolean {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (minDate) {
    const min = new Date(
      minDate.getFullYear(),
      minDate.getMonth(),
      minDate.getDate(),
    );
    if (day.getTime() < min.getTime()) {
      return true;
    }
  }
  if (maxDate) {
    const max = new Date(
      maxDate.getFullYear(),
      maxDate.getMonth(),
      maxDate.getDate(),
    );
    if (day.getTime() > max.getTime()) {
      return true;
    }
  }
  return false;
}
