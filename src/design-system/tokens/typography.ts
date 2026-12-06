export const FontFamily = {
  regular: 'System',
  medium: 'System',
  semibold: 'System',
  bold: 'System',
} as const;

export const FontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const FontSize = {
  caption: 12,
  label: 14,
  body: 16,
  bodyLarge: 18,
  title: 22,
  headline: 28,
  display: 34,
} as const;

export const LineHeight = {
  caption: 16,
  label: 20,
  body: 24,
  bodyLarge: 26,
  title: 28,
  headline: 34,
  display: 40,
} as const;

export const LetterSpacing = {
  tight: -0.4,
  normal: 0,
  wide: 0.4,
} as const;

export type TextVariant =
  | 'display'
  | 'headline'
  | 'title'
  | 'bodyLarge'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'caption'
  | 'button';

export interface TextStyleToken {
  fontFamily: string;
  fontWeight: '400' | '500' | '600' | '700';
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
}

export const Typography: Record<TextVariant, TextStyleToken> = {
  display: {
    fontFamily: FontFamily.bold,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.display,
    lineHeight: LineHeight.display,
    letterSpacing: LetterSpacing.tight,
  },
  headline: {
    fontFamily: FontFamily.bold,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.headline,
    lineHeight: LineHeight.headline,
    letterSpacing: LetterSpacing.tight,
  },
  title: {
    fontFamily: FontFamily.semibold,
    fontWeight: FontWeight.semibold,
    fontSize: FontSize.title,
    lineHeight: LineHeight.title,
    letterSpacing: LetterSpacing.normal,
  },
  bodyLarge: {
    fontFamily: FontFamily.regular,
    fontWeight: FontWeight.regular,
    fontSize: FontSize.bodyLarge,
    lineHeight: LineHeight.bodyLarge,
    letterSpacing: LetterSpacing.normal,
  },
  body: {
    fontFamily: FontFamily.regular,
    fontWeight: FontWeight.regular,
    fontSize: FontSize.body,
    lineHeight: LineHeight.body,
    letterSpacing: LetterSpacing.normal,
  },
  bodyStrong: {
    fontFamily: FontFamily.semibold,
    fontWeight: FontWeight.semibold,
    fontSize: FontSize.body,
    lineHeight: LineHeight.body,
    letterSpacing: LetterSpacing.normal,
  },
  label: {
    fontFamily: FontFamily.medium,
    fontWeight: FontWeight.medium,
    fontSize: FontSize.label,
    lineHeight: LineHeight.label,
    letterSpacing: LetterSpacing.normal,
  },
  caption: {
    fontFamily: FontFamily.regular,
    fontWeight: FontWeight.regular,
    fontSize: FontSize.caption,
    lineHeight: LineHeight.caption,
    letterSpacing: LetterSpacing.wide,
  },
  button: {
    fontFamily: FontFamily.semibold,
    fontWeight: FontWeight.semibold,
    fontSize: FontSize.body,
    lineHeight: LineHeight.body,
    letterSpacing: LetterSpacing.wide,
  },
};
