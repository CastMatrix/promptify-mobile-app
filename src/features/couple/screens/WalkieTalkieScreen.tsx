import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { RTCView } from 'react-native-webrtc';
import Svg, { Path } from 'react-native-svg';

import {
  AppButton,
  AppIcon,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { WalkieBackdrop } from '../components/WalkieBackdrop';
import { WalkieCats } from '../components/WalkieCats';
import { WalkieMicStage } from '../components/WalkieMicStage';
import { hapticTonearmPickup, hapticTonearmRest } from '../model/haptics';
import { useWalkieCall } from '../hooks/useWalkieCall';
import { useCoupleStore } from '../store/useCoupleStore';

export function WalkieTalkieScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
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
      <Screen
        scroll={false}
        edges={['top', 'left', 'right', 'bottom']}
        backdrop={<WalkieBackdrop />}
      >
        <WalkieHeader
          onClose={() => navigation.goBack()}
          kicker={t('play.groups.live')}
          title={t('play.tiles.walkie.title')}
          subtitle={t('walkie.subtitle')}
        />
        <View
          style={{
            backgroundColor:
              theme.mode === 'dark'
                ? 'rgba(30,30,36,0.72)'
                : 'rgba(255,255,255,0.62)',
            borderRadius: theme.radius.xl,
            padding: theme.spacing.xl,
            gap: theme.spacing.md,
          }}
        >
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
        </View>
      </Screen>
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
    : t('walkie.waitingFor', { partner });

  const caption = call.partnerTransmitting
    ? t('walkie.partnerSpeaking', { partner })
    : call.phase === 'live'
    ? t('walkie.partnerListening', { partner })
    : call.phase === 'waiting'
    ? t('walkie.waitingHint')
    : t('walkie.connecting');

  const connectedLabel =
    call.phase === 'live'
      ? t('walkie.connected')
      : call.phase === 'connecting'
      ? t('walkie.connecting')
      : t('walkie.waiting');

  const canTalk = call.phase === 'live';

  return (
    <Screen
      scroll={false}
      edges={['top', 'left', 'right', 'bottom']}
      backdrop={<WalkieBackdrop />}
    >
      <WalkieHeader
        onClose={() => navigation.goBack()}
        kicker={t('play.groups.live')}
        title={t('play.tiles.walkie.title')}
        subtitle={t('walkie.subtitle')}
      />

      <WalkieMicStage
        headline={headline}
        caption={caption}
        connectedLabel={connectedLabel}
        connected={call.phase === 'live'}
        speaking={speaking}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('walkie.holdToSpeakA11y')}
        accessibilityState={{ disabled: !canTalk, busy: call.transmitting }}
        disabled={!canTalk}
        onPressIn={() => {
          call.pressToTalk();
          hapticTonearmPickup();
        }}
        onPressOut={() => {
          call.releaseToTalk();
          hapticTonearmRest();
        }}
        style={({ pressed }) => ({
          minHeight: 76,
          borderRadius: 28,
          paddingHorizontal: theme.spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          backgroundColor: call.transmitting
            ? theme.colors.primary
            : theme.mode === 'dark'
            ? 'rgba(30,30,36,0.72)'
            : 'rgba(255,255,255,0.58)',
          borderWidth: 1,
          borderColor: call.transmitting
            ? theme.colors.primary
            : 'rgba(255,255,255,0.7)',
          opacity: canTalk ? 1 : 0.5,
          transform: [{ scale: pressed || call.transmitting ? 0.985 : 1 }],
        })}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: call.transmitting
              ? 'rgba(255,255,255,0.18)'
              : theme.colors.primary,
          }}
        >
          <AppIcon name="mic" color="#FFFFFF" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText
            variant="label"
            color={
              call.transmitting ? theme.colors.onPrimary : theme.colors.text
            }
          >
            {call.transmitting
              ? t('walkie.transmitting')
              : t('walkie.holdToSpeak')}
          </AppText>
          <AppText
            variant="caption"
            color={
              call.transmitting
                ? 'rgba(255,255,255,0.82)'
                : theme.colors.textSecondary
            }
          >
            {t('walkie.pressAndHold')}
          </AppText>
        </View>
        <View
          style={{
            height: 28,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 3,
          }}
        >
          {bars.map((height, index) => (
            <View
              key={`bar-${index}`}
              style={{
                width: 3,
                height: Math.max(6, height * 0.7),
                borderRadius: 2,
                backgroundColor: call.transmitting
                  ? theme.colors.onPrimary
                  : theme.colors.primary,
                opacity: speaking ? 1 : 0.28,
              }}
            />
          ))}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          call.soundOn ? t('walkie.soundOn') : t('walkie.soundOff')
        }
        accessibilityState={{ selected: call.soundOn }}
        onPress={call.toggleSound}
        style={{
          alignSelf: 'flex-start',
          minHeight: 44,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          backgroundColor: call.soundOn
            ? theme.colors.primary
            : theme.mode === 'dark'
            ? 'rgba(30,30,36,0.72)'
            : 'rgba(255,255,255,0.58)',
          borderWidth: 1,
          borderColor: call.soundOn
            ? theme.colors.primary
            : 'rgba(255,255,255,0.7)',
        }}
      >
        <SpeakerIcon
          color={call.soundOn ? theme.colors.onPrimary : theme.colors.text}
          muted={!call.soundOn}
        />
        <AppText
          variant="label"
          color={call.soundOn ? theme.colors.onPrimary : theme.colors.text}
        >
          {call.soundOn ? t('walkie.soundOn') : t('walkie.soundOff')}
        </AppText>
      </Pressable>

      <WalkieCats />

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
    </Screen>
  );
}

function WalkieHeader({
  kicker,
  title,
  subtitle,
  onClose,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            backgroundColor:
              theme.mode === 'dark'
                ? 'rgba(30,30,36,0.55)'
                : 'rgba(255,255,255,0.5)',
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs,
          }}
        >
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: theme.colors.primary,
            }}
          />
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {kicker}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={{
            minHeight: 40,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            backgroundColor:
              theme.mode === 'dark'
                ? 'rgba(30,30,36,0.55)'
                : 'rgba(255,255,255,0.55)',
          }}
        >
          <AppIcon name="close" size="sm" color={theme.colors.text} />
          <AppText variant="label">{t('common.close')}</AppText>
        </Pressable>
      </View>
      <AppText variant="headline">{title}</AppText>
      <AppText color={theme.colors.textSecondary}>{subtitle}</AppText>
    </View>
  );
}

function SpeakerIcon({ color, muted }: { color: string; muted: boolean }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 9.5h3.2L12 6v12l-4.8-3.5H4V9.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {muted ? (
        <Path
          d="M16 9.5 20 14.5M20 9.5 16 14.5"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      ) : (
        <Path
          d="M16 9.2c1.2 1 1.2 4.6 0 5.6M18.4 7.4c2.2 1.8 2.2 7.4 0 9.2"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}
