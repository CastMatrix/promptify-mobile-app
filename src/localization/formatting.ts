import i18n, { getEffectiveLanguage } from './i18n';

/**
 * Locale-aware date/time/number formatting. All formatters read the
 * currently effective language, so output follows the user's chosen
 * language without threading a locale through every call site.
 * `Intl` data comes from the platform (ICU on Android, Foundation on
 * iOS), which covers Tamil and Hindi on modern devices.
 */

type DateLike = Date | string | number;

/**
 * Some Android builds (for example ColorOS with Hermes) ship without
 * `Intl.RelativeTimeFormat`. Feature-detect once and fall back to
 * localized template strings so those devices keep working instead of
 * crashing on the Today screen.
 */
function hasRelativeTimeFormat(): boolean {
  return typeof Intl.RelativeTimeFormat === 'function';
}

function toDate(value: DateLike): Date {
  return typeof value === 'string' || typeof value === 'number'
    ? new Date(value)
    : value;
}

function startOfDayTime(date: Date): number {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

/** "10:55 AM" in the active locale. */
export function formatClockTime(value: DateLike): string {
  return new Intl.DateTimeFormat(getEffectiveLanguage(), {
    hour: 'numeric',
    minute: '2-digit',
  }).format(toDate(value));
}

/**
 * Chat day separator: localized "Today" / "Yesterday" for the last two
 * days, otherwise "Mon, 11 Dec 2026"-style in the active locale.
 */
export function formatDayLabel(
  value: DateLike,
  now: Date = new Date(),
): string {
  const date = toDate(value);
  const diffDays = Math.round(
    (startOfDayTime(now) - startOfDayTime(date)) / 86_400_000,
  );
  if (diffDays === 0 || diffDays === 1) {
    if (hasRelativeTimeFormat()) {
      const label = new Intl.RelativeTimeFormat(getEffectiveLanguage(), {
        numeric: 'auto',
        style: 'long',
      }).format(diffDays === 0 ? 0 : -1, 'day');
      // English renders "today"/"yesterday"; sentence-case it for the
      // separator pill. No-ops for Tamil/Hindi scripts.
      return label.charAt(0).toUpperCase() + label.slice(1);
    }
    return i18n.t(diffDays === 0 ? 'formatting.today' : 'formatting.yesterday');
  }
  return new Intl.DateTimeFormat(getEffectiveLanguage(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

type RelativeUnit = 'second' | 'minute' | 'hour' | 'day' | 'month' | 'year';

/** "5 min ago" / "2 hours ago" / "yesterday" in the active locale. */
export function formatRelativeTime(
  value: DateLike,
  now: Date = new Date(),
): string {
  const diffSeconds = Math.round(
    (toDate(value).getTime() - now.getTime()) / 1000,
  );
  const abs = Math.abs(diffSeconds);
  let amount: number;
  let unit: RelativeUnit;
  if (abs < 60) {
    amount = diffSeconds;
    unit = 'second';
  } else if (abs < 3600) {
    amount = Math.round(diffSeconds / 60);
    unit = 'minute';
  } else if (abs < 86_400) {
    amount = Math.round(diffSeconds / 3600);
    unit = 'hour';
  } else if (abs < 2_592_000) {
    amount = Math.round(diffSeconds / 86_400);
    unit = 'day';
  } else if (abs < 31_536_000) {
    amount = Math.round(diffSeconds / 2_592_000);
    unit = 'month';
  } else {
    amount = Math.round(diffSeconds / 31_536_000);
    unit = 'year';
  }
  if (hasRelativeTimeFormat()) {
    return new Intl.RelativeTimeFormat(getEffectiveLanguage(), {
      numeric: 'auto',
      style: 'long',
    }).format(amount, unit);
  }
  // Fallback for builds without Intl.RelativeTimeFormat. Templates are
  // past-tense ("ago"); future timestamps degrade gracefully.
  if (amount === 0) {
    return i18n.t('formatting.justNow');
  }
  return i18n.t(`relative.${unit}`, { count: Math.abs(amount) });
}

/** Locale-grouped number, no forced decimals: 14048 -> "14,048". */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(getEffectiveLanguage(), {
    maximumFractionDigits: 0,
  }).format(value);
}

/** Distance in km with one optional decimal: 12.5 -> "12.5". */
export function formatDistanceKm(value: number): string {
  return new Intl.NumberFormat(getEffectiveLanguage(), {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(value);
}

/** Two-digit localized number for clocks/timers: 5 -> "05". */
export function formatPaddedNumber(value: number): string {
  return new Intl.NumberFormat(getEffectiveLanguage(), {
    minimumIntegerDigits: 2,
    maximumFractionDigits: 0,
  }).format(value);
}

/** Short localized date: "11 Dec" in the active locale. */
export function formatShortDate(value: DateLike): string {
  return new Intl.DateTimeFormat(getEffectiveLanguage(), {
    month: 'short',
    day: 'numeric',
  }).format(toDate(value));
}

/** Localized date + time for countdowns: "11 December, 10:55 AM". */
export function formatDateTime(value: DateLike): string {
  return new Intl.DateTimeFormat(getEffectiveLanguage(), {
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(toDate(value));
}
