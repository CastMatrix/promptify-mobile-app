import { useState } from 'react';
import { ActivityIndicator, Linking, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppError, toUserMessage } from '../../../core/errors/AppError';
import i18n from '../../../localization/i18n';
import {
  AppButton,
  AppInput,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { SoftCard } from '../../couple/components/SoftCard';
import { usePartnerHome } from '../hooks/useVinylRecords';
import { isInviteCode, normalizeInviteCode } from '../model/inviteCode';
import type { PartnerHome } from '../model/types';

function messageFrom(error: unknown): string | undefined {
  return error instanceof AppError ? toUserMessage(error) : undefined;
}

function inviteMessage(code: string): string {
  return i18n.t('partnerLink.inviteShareMessage', { code });
}

async function shareCode(code: string): Promise<void> {
  await Share.share({ message: inviteMessage(code) });
}

async function shareOnWhatsApp(code: string): Promise<void> {
  const url = `whatsapp://send?text=${encodeURIComponent(inviteMessage(code))}`;
  try {
    if (await Linking.canOpenURL(url)) {
      await Linking.openURL(url);
      return;
    }
  } catch {
    // Fall through to the system share sheet when WhatsApp is unavailable.
  }
  await shareCode(code);
}

export function PartnerLinkCard({
  home,
  checking = false,
  onCheckAgain,
}: {
  home: PartnerHome | null;
  checking?: boolean;
  onCheckAgain?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { create, join } = usePartnerHome();
  const [code, setCode] = useState('');

  if (home?.status === 'linked') {
    return (
      <SoftCard>
        <AppText variant="bodyStrong">{t('partnerLink.linkedTitle')}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {home.partnerName
            ? t('partnerLink.linkedBodyWithName', { partner: home.partnerName })
            : t('partnerLink.linkedBody')}
        </AppText>
      </SoftCard>
    );
  }

  if (home?.status === 'pending') {
    const inviteCode = home.inviteCode;
    return (
      <SoftCard>
        <AppText variant="bodyStrong">{t('partnerLink.shareTitle')}</AppText>
        <AppText variant="headline" selectable>
          {inviteCode ?? t('partnerLink.waitingCode')}
        </AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('partnerLink.shareHint')}
        </AppText>
        {inviteCode ? (
          <>
            <AppButton
              label={t('partnerLink.shareCode')}
              onPress={() => {
                shareCode(inviteCode).catch(() => undefined);
              }}
            />
            <AppButton
              label={t('partnerLink.whatsapp')}
              variant="secondary"
              onPress={() => {
                shareOnWhatsApp(inviteCode).catch(() => undefined);
              }}
            />
          </>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          <ActivityIndicator color={theme.colors.primary} />
          <AppText
            variant="caption"
            color={theme.colors.textSecondary}
            style={{ flex: 1 }}
          >
            {t('partnerLink.waitingJoin')}
          </AppText>
          {onCheckAgain ? (
            <AppButton
              label={t('partnerLink.checkAgain')}
              variant="ghost"
              size="sm"
              fullWidth={false}
              loading={checking}
              onPress={onCheckAgain}
            />
          ) : null}
        </View>
      </SoftCard>
    );
  }

  const joinError = messageFrom(join.error);

  return (
    <SoftCard>
      <AppText variant="bodyStrong">{t('partnerLink.startTitle')}</AppText>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('partnerLink.startBody')}
      </AppText>
      <AppButton
        label={t('partnerLink.createHome')}
        loading={create.isPending}
        onPress={() => create.mutate()}
      />
      {create.error ? (
        <AppText variant="caption" color={theme.colors.error}>
          {messageFrom(create.error) ?? t('partnerLink.createFailed')}
        </AppText>
      ) : null}
      <AppText variant="label" color={theme.colors.textSecondary}>
        {t('partnerLink.alreadyHaveCode')}
      </AppText>
      <View style={{ gap: theme.spacing.sm }}>
        <AppInput
          label={t('partnerLink.partnerCode')}
          placeholder="K7P-92X"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          value={code}
          onChangeText={setCode}
          helperText={t('partnerLink.codeHelper')}
          error={joinError}
        />
        <AppButton
          label={t('partnerLink.joinHome')}
          variant="secondary"
          disabled={!isInviteCode(code)}
          loading={join.isPending}
          onPress={() => join.mutate(normalizeInviteCode(code))}
        />
      </View>
    </SoftCard>
  );
}
