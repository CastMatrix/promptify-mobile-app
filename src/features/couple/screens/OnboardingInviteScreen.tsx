import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PartnerLinkCard } from '../../vinyl/components/PartnerLinkCard';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { QaBackdrop } from '../components/QaBackdrop';

function welcomeCopy(
  t: TFunction,
  status: string | undefined,
): {
  kicker: string;
  title: string;
  body: string;
} {
  if (status === 'linked') {
    return {
      kicker: t('onboarding.kicker'),
      title: t('onboarding.linkedTitle'),
      body: t('onboarding.linkedBody'),
    };
  }
  if (status === 'pending') {
    return {
      kicker: t('onboarding.kicker'),
      title: t('onboarding.pendingTitle'),
      body: t('onboarding.pendingBody'),
    };
  }
  return {
    kicker: t('onboarding.kicker'),
    title: t('onboarding.defaultTitle'),
    body: t('onboarding.defaultBody'),
  };
}

/**
 * The app entry screen, powered by the real couples API. Creating a home returns an
 * invite code, joining with a partner's code links both accounts, and a linked home
 * opens the shared app.
 */
export function OnboardingInviteScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { home } = usePartnerHome();
  const status = home.data?.status;
  const copy = welcomeCopy(t, status);
  const errorMessage =
    home.error instanceof AppError
      ? toUserMessage(home.error)
      : t('onboarding.loadError');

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
            {t('onboarding.checking')}
          </AppText>
        </View>
      ) : home.isError ? (
        <View style={{ gap: theme.spacing.md }}>
          <AppText variant="body" color={theme.colors.textSecondary}>
            {errorMessage}
          </AppText>
          <AppButton
            label={t('common.retry')}
            variant="outline"
            fullWidth={false}
            loading={home.isFetching}
            onPress={() => {
              home.refetch().catch(() => undefined);
            }}
          />
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('onboarding.pairFirst')}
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
        {t('onboarding.footer')}
      </AppText>
    </Screen>
  );
}
