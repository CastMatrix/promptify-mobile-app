import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../localization/formatting';

import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import { BRUSH_SIZES, DOODLE_COLORS } from '../model/doodle';

export function DrawTools({
  color,
  brush,
  onColor,
  onBrush,
  onUndo,
  onClear,
}: {
  color: string;
  brush: number;
  onColor: (color: string) => void;
  onBrush: (brush: number) => void;
  onUndo: () => void;
  onClear: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ gap: theme.spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {DOODLE_COLORS.map(swatch => {
          const selected = swatch === color;
          return (
            <Pressable
              key={swatch}
              accessibilityRole="button"
              accessibilityLabel={t('drawTools.colorA11y', { color: swatch })}
              accessibilityState={{ selected }}
              onPress={() => onColor(swatch)}
              style={{
                width: Dimensions.touchTarget,
                height: Dimensions.touchTarget,
                borderRadius: theme.radius.pill,
                backgroundColor: swatch,
                borderWidth: selected ? 3 : 1,
                borderColor: selected ? theme.colors.text : theme.colors.border,
              }}
            />
          );
        })}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {BRUSH_SIZES.map(size => {
          const selected = size === brush;
          return (
            <Pressable
              key={size}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('drawTools.brushA11y', {
                size: formatNumber(size),
              })}
              onPress={() => onBrush(size)}
              style={{
                minHeight: Dimensions.touchTarget,
                minWidth: Dimensions.touchTarget,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected
                  ? theme.colors.primary
                  : theme.colors.surface,
              }}
            >
              <AppText
                color={selected ? theme.colors.onPrimary : theme.colors.text}
              >
                {formatNumber(size)}
              </AppText>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('drawTools.undo')}
          onPress={onUndo}
          style={toolStyle(theme.colors.surface, theme.colors.border)}
        >
          <AppText>{t('drawTools.undo')}</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('drawTools.clear')}
          onPress={onClear}
          style={toolStyle(theme.colors.surface, theme.colors.border)}
        >
          <AppText>{t('drawTools.clear')}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

function toolStyle(backgroundColor: string, borderColor: string) {
  return {
    minHeight: Dimensions.touchTarget,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor,
    borderWidth: 1,
    borderColor,
  };
}
