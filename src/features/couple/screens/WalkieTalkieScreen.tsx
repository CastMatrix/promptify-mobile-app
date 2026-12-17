import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { RTCView } from 'react-native-webrtc';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { hapticTonearmPickup, hapticTonearmRest } from '../model/haptics';
import { useWalkieCall } from '../hooks/useWalkieCall';
import { useCoupleStore } from '../store/useCoupleStore';

export function WalkieTalkieScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const partner = useCoupleStore(state => state.partner);
  const call = useWalkieCall();

  const speaking = call.transmitting || call.partnerTransmitting;
  const [bars, setBars] = useState([8, 14, 10, 18, 12]);
  useEffect(() => {
    if (!speaking) {
      return undefined;
    }
    const timer = setInterval(() => {
      setBars(
        [8, 12, 16, 20, 14].map(size => size + Math.round(Math.random() * 10)),
      );
    }, 140);
    return () => clearInterval(timer);
  }, [speaking]);

  if (call.phase === 'denied' || call.phase === 'error') {
    return (
      <PlayFrame
        kicker={t('play.groups.live')}
        title={t('play.tiles.walkie.title')}
      >
        <SoftCard>
          <AppText variant="label">
            {call.phase === 'denied'
              ? t('walkie.micDenied')
              : t('walkie.genericError')}
          </AppText>
          <AppButton
            label={t('common.retry')}
            variant="outline"
            onPress={call.retry}
          />
        </SoftCard>
      </PlayFrame>
    );
  }

  const headline = call.transmitting
    ? t('walkie.transmitting')
    : call.partnerTransmitting
    ? t('walkie.partnerSpeaking', { partner })
    : call.phase === 'live'
    ? t('walkie.live')
    : call.phase === 'connecting'
    ? t('walkie.connecting')
    : t('watchParty.waitingForPartner', { partner });

  const canTalk = call.phase === 'live';

  return (
    <PlayFrame
      kicker={t('play.groups.live')}
      title={t('play.tiles.walkie.title')}
    >
      <View
        style={{
          minHeight: 140,
          borderRadius: theme.radius.xl,
          backgroundColor: theme.colors.primary,
          borderWidth: 6,
          borderColor: 'rgba(255,255,255,0.35)',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
        }}
      >
        <AppText
          variant="headline"
          color={theme.colors.onPrimary}
          align="center"
        >
          {headline}
        </AppText>
        <View
          style={{
            height: 36,
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: theme.spacing.xs,
          }}
        >
          {bars.map((height, index) => (
            <View
              key={`bar-${index}`}
              style={{
                width: 8,
                height,
                borderRadius: theme.radius.pill,
                backgroundColor: theme.colors.onPrimary,
                opacity: speaking ? 1 : 0.35,
              }}
            />
          ))}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('walkie.holdToSpeakA11y')}
        accessibilityState={{ disabled: !canTalk }}
        disabled={!canTalk}
        onPressIn={() => {
          call.pressToTalk();
          hapticTonearmPickup();
        }}
        onPressOut={() => {
          call.releaseToTalk();
          hapticTonearmRest();
        }}
        style={{
          minHeight: 96,
          borderRadius: theme.radius.xl,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: call.transmitting
            ? theme.colors.primary
            : theme.colors.surfaceElevated,
          opacity: canTalk ? 1 : 0.45,
        }}
      >
        <AppText
          variant="label"
          color={call.transmitting ? theme.colors.onPrimary : theme.colors.text}
        >
          {call.transmitting
            ? t('walkie.transmitting')
            : t('walkie.holdToSpeak')}
        </AppText>
      </Pressable>

      <AppButton
        label={call.soundOn ? t('walkie.soundOn') : t('walkie.soundOff')}
        variant={call.soundOn ? 'primary' : 'outline'}
        fullWidth={false}
        onPress={call.toggleSound}
      />

      {call.remoteStreamURL ? (
        <RTCView
          streamURL={call.remoteStreamURL}
          objectFit="cover"
          style={{
            width: 2,
            height: 2,
            opacity: 0.01,
            position: 'absolute',
          }}
        />
      ) : null}
    </PlayFrame>
  );
}
