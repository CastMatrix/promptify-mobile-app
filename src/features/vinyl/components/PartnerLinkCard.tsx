import { useState } from 'react';
import { ActivityIndicator, Linking, Share, View } from 'react-native';

import { AppError } from '../../../core/errors/AppError';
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
  return error instanceof AppError ? error.userMessage : undefined;
}

function inviteMessage(code: string): string {
  return `Join my Promptify home with code ${code}. Once you're in, we can send each other voice records pressed on vinyl.`;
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
  const { create, join } = usePartnerHome();
  const [code, setCode] = useState('');

  if (home?.status === 'linked') {
    return (
      <SoftCard>
        <AppText variant="bodyStrong">Your home is linked</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {home.partnerName
            ? `You and ${home.partnerName} share one home now. Voice records you send travel straight to each other's turntable.`
            : "Voice records you send travel straight to each other's turntable."}
        </AppText>
      </SoftCard>
    );
  }

  if (home?.status === 'pending') {
    const inviteCode = home.inviteCode;
    return (
      <SoftCard>
        <AppText variant="bodyStrong">
          Share this code with your partner
        </AppText>
        <AppText variant="headline" selectable>
          {inviteCode ?? 'Waiting for your partner'}
        </AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          Your partner opens Promptify, chooses “I have a code”, and enters it.
          This screen moves into your shared home on its own the moment they
          join.
        </AppText>
        {inviteCode ? (
          <>
            <AppButton
              label="Share invite code"
              onPress={() => {
                shareCode(inviteCode).catch(() => undefined);
              }}
            />
            <AppButton
              label="Send on WhatsApp"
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
            Waiting for your partner to join…
          </AppText>
          {onCheckAgain ? (
            <AppButton
              label="Check again"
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
      <AppText variant="bodyStrong">Start your shared home</AppText>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        Create a home and share its code, or enter the code your partner sent
        you. Once linked, your shared home opens and voice records can travel
        between your two turntables.
      </AppText>
      <AppButton
        label="Create home"
        loading={create.isPending}
        onPress={() => create.mutate()}
      />
      {create.error ? (
        <AppText variant="caption" color={theme.colors.error}>
          {messageFrom(create.error) ?? 'That did not work. Try again.'}
        </AppText>
      ) : null}
      <AppText variant="label" color={theme.colors.textSecondary}>
        Already have a code?
      </AppText>
      <View style={{ gap: theme.spacing.sm }}>
        <AppInput
          label="Partner's code"
          placeholder="K7P-92X"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          value={code}
          onChangeText={setCode}
          helperText="Three characters, a dash, then three more. For example K7P-92X."
          error={joinError}
        />
        <AppButton
          label="Join home"
          variant="secondary"
          disabled={!isInviteCode(code)}
          loading={join.isPending}
          onPress={() => join.mutate(normalizeInviteCode(code))}
        />
      </View>
    </SoftCard>
  );
}
