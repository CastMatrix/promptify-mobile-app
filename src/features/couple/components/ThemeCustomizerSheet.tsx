import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { FRAME_CHOICES, FONT_CHOICES, frameChrome } from '../model/widgetStyle';
import { useCoupleStore } from '../store/useCoupleStore';

export function ThemeCustomizerSheet() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const widgetTheme = useCoupleStore(state => state.widgetTheme);
  const setWidgetFrame = useCoupleStore(state => state.setWidgetFrame);
  const setWidgetFont = useCoupleStore(state => state.setWidgetFont);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">{t('widgetThemes.headline')}</AppText>
        <AppButton
          label={t('common.close')}
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <AppText color={theme.colors.textSecondary}>
        {t('widgetThemes.intro')}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {FRAME_CHOICES.map(option => {
          const selected = widgetTheme.activeFrame === option.id;
          return (
            <AppButton
              key={option.id}
              label={t(`widgetThemes.frames.${option.id}`, {
                defaultValue: option.label,
              })}
              variant={selected ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setWidgetFrame(option.id)}
            />
          );
        })}
      </View>
      <View
        style={[
          {
            height: 88,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.surface,
          },
          frameChrome(widgetTheme.activeFrame, theme.colors.border),
        ]}
      >
        <AppText variant="label">
          {t(`widgetThemes.badges.${widgetTheme.activeFrame}`, {
            defaultValue:
              FRAME_CHOICES.find(
                option => option.id === widgetTheme.activeFrame,
              )?.badge ?? t('widgetThemes.badges.classic'),
          })}
        </AppText>
      </View>
      <AppText variant="label">{t('widgetThemes.fontHeading')}</AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {FONT_CHOICES.map(option => (
          <AppButton
            key={option.id}
            label={t(`widgetThemes.fonts.${option.id}`, {
              defaultValue: option.label,
            })}
            variant={
              widgetTheme.fontStyle === option.id ? 'secondary' : 'outline'
            }
            fullWidth={false}
            onPress={() => setWidgetFont(option.id)}
          />
        ))}
      </View>
    </Screen>
  );
}
