import { useState } from 'react';
import { Linking, Pressable, Share, View } from 'react-native';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useToast } from '../../../design-system/components/AppToast';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { DoodleCanvas } from '../components/DoodleCanvas';
import { PhoneWidgetMock } from '../components/PhoneWidgetMock';
import { DOODLE_COLORS } from '../model/doodle';
import type { PartnerRole } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

export function OnboardingInviteScreen() {
  const theme = useTheme();
  const toast = useToast();
  const responsive = useResponsive();
  const role = useCoupleStore(state => state.role);
  const setRole = useCoupleStore(state => state.setRole);
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const inviteCode = useCoupleStore(state => state.inviteCode);
  const strokes = useCoupleStore(state => state.strokes);
  const addStroke = useCoupleStore(state => state.addStroke);
  const linkAccounts = useCoupleStore(state => state.linkAccounts);
  const [copied, setCopied] = useState(false);
  const [color] = useState(DOODLE_COLORS[0] ?? '#FF6B6B');
  const canvasHeight = responsive.isLandscape ? 220 : responsive.size(240);

  const shareMessage = `${you} sent you a doodle. Use invite code ${inviteCode} to link your home screens.`;

  const copyCode = () => {
    setCopied(true);
    toast.show(`Copied ${inviteCode}`);
    setTimeout(() => setCopied(false), 2000);
    void Share.share({ message: inviteCode });
  };

  const shareWhatsApp = async () => {
    const url = `whatsapp://send?text=${encodeURIComponent(shareMessage)}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
        return;
      }
    } catch {
      // Fall through to the system share sheet when WhatsApp is unavailable.
    }
    await Share.share({ message: shareMessage });
  };

  return (
    <Screen>
      <RoleToggle role={role} onChange={setRole} />
      {role === 'creator' ? (
        <>
          <AppText variant="headline">
            Send your first doodle to unlock your shared home screen
          </AppText>
          <DoodleCanvas
            strokes={strokes}
            color={color}
            brush={6}
            height={canvasHeight}
            onStrokeEnd={addStroke}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Invite code ${inviteCode}`}
            onPress={copyCode}
            style={{
              minHeight: Dimensions.touchTarget,
              borderRadius: theme.radius.xl,
              backgroundColor: theme.colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              padding: theme.spacing.lg,
              ...theme.shadows.sm,
            }}
          >
            <AppText variant="title">{inviteCode}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {copied ? 'Copied' : 'Tap to copy'}
            </AppText>
          </Pressable>
          <AppButton
            label="Share Invite Link on WhatsApp"
            onPress={() => void shareWhatsApp()}
          />
          <AppButton
            label="Open shared home"
            variant="ghost"
            onPress={linkAccounts}
          />
        </>
      ) : (
        <>
          <AppText variant="headline">{`${partner} drew this for you!`}</AppText>
          <AppText color={theme.colors.textSecondary}>
            This is the widget waiting on your home screen. Accept the invite to
            answer back.
          </AppText>
          <PhoneWidgetMock strokes={strokes} />
          <AppButton label="Accept & Link Accounts" onPress={linkAccounts} />
        </>
      )}
    </Screen>
  );
}

function RoleToggle({
  role,
  onChange,
}: {
  role: PartnerRole;
  onChange: (role: PartnerRole) => void;
}) {
  const theme = useTheme();
  const options: { id: PartnerRole; label: string }[] = [
    { id: 'creator', label: 'Partner A: Creator' },
    { id: 'invited', label: 'Partner B: Invited' },
  ];
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.pill,
        padding: theme.spacing.xs,
        gap: theme.spacing.xs,
      }}
    >
      {options.map(option => {
        const selected = option.id === role;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.id)}
            style={{
              flex: 1,
              minHeight: Dimensions.touchTarget,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.sm,
              backgroundColor: selected ? theme.colors.primary : 'transparent',
            }}
          >
            <AppText
              variant="label"
              align="center"
              color={selected ? theme.colors.onPrimary : theme.colors.text}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
