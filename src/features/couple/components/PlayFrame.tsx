import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { QaBackdrop } from './QaBackdrop';

export function PlayFrame({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        }}
      >
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {kicker}
          </AppText>
          <AppText variant="headline">{title}</AppText>
        </View>
        <AppButton
          label={t('common.close')}
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      {children}
    </Screen>
  );
}
