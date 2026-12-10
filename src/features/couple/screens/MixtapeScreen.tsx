import { View } from 'react-native';

import { AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { MixtapeVinyl } from '../components/MixtapeVinyl';
import { QaBackdrop } from '../components/QaBackdrop';

export function MixtapeScreen() {
  const theme = useTheme();
  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          Sync
        </AppText>
        <AppText variant="headline">Your mixtape</AppText>
      </View>
      <MixtapeVinyl />
    </Screen>
  );
}
