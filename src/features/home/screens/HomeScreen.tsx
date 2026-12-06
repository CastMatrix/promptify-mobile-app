import { View } from 'react-native';

import { appConfig, getEnv } from '../../../core/config/appConfig';
import { getRemoteConfigValues } from '../../../core/firebase/remoteConfig';
import { useNetworkStore } from '../../../core/network/networkMonitor';
import { AppCard, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';

export function HomeScreen() {
  const theme = useTheme();
  const responsive = useResponsive();
  const online = useNetworkStore(state => state.isConnected);
  const remote = getRemoteConfigValues();
  const env = getEnv();

  return (
    <Screen>
      <AppText variant="headline">Home</AppText>
      <AppText color={theme.colors.textSecondary}>
        {online
          ? 'You are online.'
          : 'You are offline. Cached screens stay available.'}
      </AppText>
      {remote.maintenanceMode ? (
        <AppCard>
          <AppText variant="bodyStrong">Maintenance</AppText>
          <AppText color={theme.colors.textSecondary}>
            The service is in maintenance mode.
          </AppText>
        </AppCard>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.md,
        }}
      >
        {['Session', 'Design', 'Network'].map(item => (
          <AppCard
            key={item}
            style={{ width: responsive.columns === 1 ? '100%' : '48%' }}
          >
            <AppText variant="title">{item}</AppText>
            <AppText color={theme.colors.textSecondary}>
              {item === 'Network'
                ? env.APP_ENV
                : `${appConfig.name} ${appConfig.version}`}
            </AppText>
          </AppCard>
        ))}
      </View>
    </Screen>
  );
}
