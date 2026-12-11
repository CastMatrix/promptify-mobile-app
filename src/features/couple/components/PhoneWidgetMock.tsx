import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import type { Stroke } from '../model/types';
import { WidgetPreviewCard } from './WidgetPreviewCard';

export function PhoneWidgetMock({ strokes }: { strokes: Stroke[] }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const width = Math.min(responsive.size(300), 360);
  const widgetHeight = Math.round(width * 0.62);

  return (
    <View style={{ alignItems: 'center' }}>
      <View
        accessibilityLabel={t('widgets.widgetPreviewA11y')}
        style={{
          width,
          borderRadius: 36,
          borderWidth: 8,
          borderColor: theme.mode === 'dark' ? '#2A2A32' : '#1C1C1F',
          backgroundColor: '#0E0E12',
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
      >
        <AppText align="center" color="#F7F1EA" variant="title">
          9:41
        </AppText>
        <WidgetPreviewCard
          strokes={strokes}
          snap={null}
          height={widgetHeight}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {['📞', '💬', '📷', '🎵'].map(icon => (
            <View
              key={icon}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: '#1E1E24',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText>{icon}</AppText>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
