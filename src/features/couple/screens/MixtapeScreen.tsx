import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useFeature } from '../../../core/features/featureFlags';
import { AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { RecordsSection } from '../../vinyl/components/RecordsSection';
import { MixtapeVinyl } from '../components/MixtapeVinyl';
import { QaBackdrop } from '../components/QaBackdrop';

export function MixtapeScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const spotify = useFeature('spotify');
  const vinylRecords = useFeature('vinylRecords');
  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('play.segments.sync')}
        </AppText>
        <AppText variant="headline">{t('features.nowPlayingTitle')}</AppText>
      </View>
      {vinylRecords ? <RecordsSection /> : null}
      {spotify ? <MixtapeVinyl /> : null}
      {!spotify && !vinylRecords ? (
        <AppText variant="body" color={theme.colors.textSecondary}>
          {t('mixtapeScreen.emptySoon')}
        </AppText>
      ) : null}
    </Screen>
  );
}
