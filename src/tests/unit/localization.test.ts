import i18n, { normalizeLanguage } from '../../localization/i18n';
import {
  formatClockTime,
  formatDateTime,
  formatDayLabel,
  formatNumber,
  formatPaddedNumber,
  formatRelativeTime,
  formatShortDate,
} from '../../localization/formatting';
import en from '../../localization/locales/en.json';
import es from '../../localization/locales/es.json';
import hi from '../../localization/locales/hi.json';
import ja from '../../localization/locales/ja.json';
import kn from '../../localization/locales/kn.json';
import ml from '../../localization/locales/ml.json';
import ta from '../../localization/locales/ta.json';
import te from '../../localization/locales/te.json';
import zh from '../../localization/locales/zh.json';

type JsonTree = { [key: string]: unknown };

function leafPaths(tree: JsonTree, prefix = ''): string[] {
  const paths: string[] = [];
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object') {
      paths.push(...leafPaths(value as JsonTree, path));
    } else {
      paths.push(path);
    }
  }
  return paths;
}

function valueAt(tree: JsonTree, path: string): unknown {
  let current: unknown = tree;
  for (const part of path.split('.')) {
    if (current === null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as JsonTree)[part];
  }
  return current;
}

describe('locale key parity', () => {
  const enPaths = leafPaths(en as JsonTree);

  it('english locale is populated', () => {
    expect(enPaths.length).toBeGreaterThan(200);
  });

  it.each([
    ['tamil', ta as JsonTree],
    ['hindi', hi as JsonTree],
    ['spanish', es as JsonTree],
    ['malayalam', ml as JsonTree],
    ['telugu', te as JsonTree],
    ['kannada', kn as JsonTree],
    ['chinese', zh as JsonTree],
    ['japanese', ja as JsonTree],
  ])('%s has every english key with a non-empty string', (_name, tree) => {
    const missing = enPaths.filter(path => {
      const value = valueAt(tree, path);
      return typeof value !== 'string' || value.trim().length === 0;
    });
    expect(missing).toEqual([]);
  });

  it.each([
    ['tamil', ta as JsonTree],
    ['hindi', hi as JsonTree],
    ['spanish', es as JsonTree],
    ['malayalam', ml as JsonTree],
    ['telugu', te as JsonTree],
    ['kannada', kn as JsonTree],
    ['chinese', zh as JsonTree],
    ['japanese', ja as JsonTree],
  ])('%s has no keys missing from english', (_name, tree) => {
    const extra = leafPaths(tree).filter(
      path => valueAt(en as JsonTree, path) === undefined,
    );
    expect(extra).toEqual([]);
  });
});

describe('normalizeLanguage', () => {
  it('maps regional tags to the supported primary language', () => {
    expect(normalizeLanguage('ta-IN')).toBe('ta');
    expect(normalizeLanguage('hi_Tamil')).toBe('hi');
    expect(normalizeLanguage('es-MX')).toBe('es');
    expect(normalizeLanguage('ES_es')).toBe('es');
    expect(normalizeLanguage('ml-IN')).toBe('ml');
    expect(normalizeLanguage('te-IN')).toBe('te');
    expect(normalizeLanguage('kn-IN')).toBe('kn');
    expect(normalizeLanguage('zh-CN')).toBe('zh');
    expect(normalizeLanguage('ja-JP')).toBe('ja');
    expect(normalizeLanguage('EN-us')).toBe('en');
    expect(normalizeLanguage('en')).toBe('en');
  });

  it('falls back to english for unsupported or empty input', () => {
    expect(normalizeLanguage('fr-FR')).toBe('en');
    expect(normalizeLanguage('pt-BR')).toBe('en');
    expect(normalizeLanguage('')).toBe('en');
    expect(normalizeLanguage(null)).toBe('en');
    expect(normalizeLanguage(undefined)).toBe('en');
  });
});

describe('formatting in the active language', () => {
  const now = new Date('2026-12-11T10:00:00');

  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('english day labels are Today and Yesterday', async () => {
    await i18n.changeLanguage('en');
    expect(formatDayLabel(now, now)).toBe('Today');
    const yesterday = new Date(now.getTime() - 86_400_000);
    expect(formatDayLabel(yesterday, now)).toBe('Yesterday');
  });

  it('tamil and hindi day labels differ from english', async () => {
    await i18n.changeLanguage('ta');
    const tamilToday = formatDayLabel(now, now);
    expect(tamilToday.length).toBeGreaterThan(0);
    expect(tamilToday).not.toBe('Today');

    await i18n.changeLanguage('hi');
    const hindiToday = formatDayLabel(now, now);
    expect(hindiToday.length).toBeGreaterThan(0);
    expect(hindiToday).not.toBe('Today');
  });

  it('clock, relative, short and long dates render in every language', async () => {
    for (const language of [
      'en',
      'ta',
      'hi',
      'es',
      'ml',
      'kn',
      'te',
      'zh',
      'ja',
    ] as const) {
      await i18n.changeLanguage(language);
      expect(formatClockTime(now).length).toBeGreaterThan(0);
      expect(
        formatRelativeTime(new Date(now.getTime() - 5 * 60_000), now).length,
      ).toBeGreaterThan(0);
      expect(formatShortDate(now).length).toBeGreaterThan(0);
      expect(formatDateTime(now).length).toBeGreaterThan(0);
    }
  });

  it('numbers group and pad per locale rules', async () => {
    await i18n.changeLanguage('en');
    expect(formatNumber(14048)).toBe('14,048');
    expect(formatPaddedNumber(5)).toBe('05');
    expect(formatPaddedNumber(12)).toBe('12');
  });
});

describe('formatting when Intl.RelativeTimeFormat is missing', () => {
  // Some Android builds (ColorOS/Hermes) lack RelativeTimeFormat; the
  // formatters must fall back to template strings instead of crashing.
  const now = new Date('2026-12-11T10:00:00');
  const original = Intl.RelativeTimeFormat;

  beforeAll(() => {
    (Intl as unknown as { RelativeTimeFormat?: unknown }).RelativeTimeFormat =
      undefined;
  });

  afterAll(() => {
    (Intl as unknown as { RelativeTimeFormat?: unknown }).RelativeTimeFormat =
      original;
  });

  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('english day labels come from the fallback keys', async () => {
    await i18n.changeLanguage('en');
    expect(formatDayLabel(now, now)).toBe('Today');
    expect(formatDayLabel(new Date(now.getTime() - 86_400_000), now)).toBe(
      'Yesterday',
    );
  });

  it('english relative times render ago phrases with plurals', async () => {
    await i18n.changeLanguage('en');
    expect(formatRelativeTime(new Date(now.getTime() - 5 * 60_000), now)).toBe(
      '5 minutes ago',
    );
    expect(formatRelativeTime(new Date(now.getTime() - 60_000), now)).toBe(
      '1 minute ago',
    );
    expect(formatRelativeTime(now, now)).toBe('Just now');
  });

  it('tamil fallback renders localized strings', async () => {
    await i18n.changeLanguage('ta');
    expect(formatDayLabel(now, now)).toBe('இன்று');
    expect(
      formatRelativeTime(new Date(now.getTime() - 2 * 3_600_000), now),
    ).toContain('மணி');
  });
});

describe('i18n resources', () => {
  it('resolves a known key in tamil and hindi', async () => {
    await i18n.changeLanguage('ta');
    expect(i18n.t('common.cancel')).not.toBe('common.cancel');
    await i18n.changeLanguage('hi');
    expect(i18n.t('common.cancel')).not.toBe('common.cancel');
    await i18n.changeLanguage('en');
    expect(i18n.t('common.cancel')).toBe('Cancel');
  });
});
