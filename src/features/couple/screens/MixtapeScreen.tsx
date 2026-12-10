import { View } from 'react-native';

import { useFeature } from '../../../core/features/featureFlags';
import { AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { RecordsSection } from '../../vinyl/components/RecordsSection';
import { MixtapeVinyl } from '../components/MixtapeVinyl';
import { QaBackdrop } from '../components/QaBackdrop';

export function MixtapeScreen() {
  const theme = useTheme();
  const spotify = useFeature('spotify');
  const vinylRecords = useFeature('vinylRecords');
  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          Sync
        </AppText>
        <AppText variant="headline">Your mixtape</AppText>
      </View>
      {vinylRecords ? <RecordsSection /> : null}
      {spotify ? <MixtapeVinyl /> : null}
      {!spotify && !vinylRecords ? (
        <AppText variant="body" color={theme.colors.textSecondary}>
          Your mixtape is on its way. Check back soon.
        </AppText>
      ) : null}
    </Screen>
  );
}
