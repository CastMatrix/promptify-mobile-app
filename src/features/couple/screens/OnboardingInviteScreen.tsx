import { ActivityIndicator, View } from 'react-native';

import { AppError } from '../../../core/errors/AppError';
import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PartnerLinkCard } from '../../vinyl/components/PartnerLinkCard';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { QaBackdrop } from '../components/QaBackdrop';

function welcomeCopy(status: string | undefined): {
  kicker: string;
  title: string;
  body: string;
} {
  if (status === 'linked') {
    return {
      kicker: 'Shared home',
      title: "You're linked",
      body: 'Opening your shared home, with your voice records inside.',
    };
  }
  if (status === 'pending') {
    return {
      kicker: 'Shared home',
      title: 'Invite your partner',
      body: 'Share your code so your partner can join this home. Your vinyl records travel between your two turntables.',
    };
  }
  return {
    kicker: 'Shared home',
    title: 'Link your shared home',
    body: 'Pair up with your partner to open your shared home and send each other voice records pressed on vinyl.',
  };
}

/**
 * The app entry screen, powered by the real couples API. Creating a home returns an
 * invite code, joining with a partner's code links both accounts, and a linked home
 * opens the shared app.
 */
export function OnboardingInviteScreen() {
  const theme = useTheme();
  const { home } = usePartnerHome();
  const status = home.data?.status;
  const copy = welcomeCopy(status);
  const errorMessage =
    home.error instanceof AppError
      ? home.error.userMessage
      : 'Your home could not be loaded. Check your connection and try again.';

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {copy.kicker}
        </AppText>
        <AppText variant="headline">{copy.title}</AppText>
        <AppText variant="body" color={theme.colors.textSecondary}>
          {copy.body}
        </AppText>
      </View>
      {home.isLoading ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            alignItems: 'center',
            gap: theme.spacing.md,
            paddingVertical: theme.spacing.xxl,
          }}
        >
          <ActivityIndicator color={theme.colors.primary} />
          <AppText variant="caption" color={theme.colors.textSecondary}>
            Checking your home…
          </AppText>
        </View>
      ) : home.isError ? (
        <View style={{ gap: theme.spacing.md }}>
          <AppText variant="body" color={theme.colors.textSecondary}>
            {errorMessage}
          </AppText>
          <AppButton
            label="Try again"
            variant="outline"
            fullWidth={false}
            loading={home.isFetching}
            onPress={() => {
              home.refetch().catch(() => undefined);
            }}
          />
          <AppText variant="caption" color={theme.colors.textSecondary}>
            Voice records need your shared home, so pairing comes first.
          </AppText>
        </View>
      ) : (
        <PartnerLinkCard
          home={home.data ?? null}
          checking={home.isFetching}
          onCheckAgain={() => {
            home.refetch().catch(() => undefined);
          }}
        />
      )}
      <AppText
        variant="caption"
        color={theme.colors.textSecondary}
        align="center"
      >
        Your partner signs in with their own account, then joins with your code.
      </AppText>
    </Screen>
  );
}
