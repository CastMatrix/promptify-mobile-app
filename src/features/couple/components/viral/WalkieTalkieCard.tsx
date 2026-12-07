import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

export function WalkieTalkieCard() {
  const theme = useTheme();
  const walkie = useCoupleStore(state => state.walkieTalkie);
  const setTransmitting = useCoupleStore(state => state.setTransmitting);
  const setIncomingWalkie = useCoupleStore(state => state.setIncomingWalkie);
  const setSilentWalkie = useCoupleStore(state => state.setSilentWalkie);
  const startedAt = useRef<number | null>(null);
  const [bars, setBars] = useState([8, 14, 10, 18, 12]);

  useEffect(() => {
    if (!walkie.isTransmitting && !walkie.incomingActive) {
      return undefined;
    }
    const timer = setInterval(() => {
      setBars(
        [8, 12, 16, 20, 14].map(size => size + Math.round(Math.random() * 10)),
      );
    }, 140);
    return () => clearInterval(timer);
  }, [walkie.incomingActive, walkie.isTransmitting]);

  return (
    <LabCard title="Walkie-talkie">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hold to speak"
        onPressIn={() => {
          startedAt.current = Date.now();
          setTransmitting(true);
        }}
        onPressOut={() => {
          const started = startedAt.current ?? Date.now();
          const clipSec = Math.min(
            15,
            Math.max(1, Math.round((Date.now() - started) / 1000)),
          );
          setTransmitting(false, clipSec);
          startedAt.current = null;
        }}
        style={{
          minHeight: 72,
          borderRadius: theme.radius.xl,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: walkie.isTransmitting
            ? theme.colors.primary
            : theme.colors.surfaceElevated,
        }}
      >
        <AppText
          variant="label"
          color={
            walkie.isTransmitting ? theme.colors.onPrimary : theme.colors.text
          }
        >
          {walkie.isTransmitting ? 'Transmitting' : 'Hold to speak'}
        </AppText>
      </Pressable>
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
              backgroundColor: walkie.incomingActive
                ? theme.colors.lavender
                : theme.colors.primary,
              opacity:
                walkie.isTransmitting || walkie.incomingActive ? 1 : 0.35,
            }}
          />
        ))}
      </View>
      <AppText color={theme.colors.textSecondary}>
        {`Last clip ${walkie.lastClipDurationSec}s`}
      </AppText>
      {walkie.silentModeBanner ? (
        <AppText variant="label">Silent Live Activity · radio waiting</AppText>
      ) : null}
      {walkie.incomingActive ? (
        <AppText variant="label" color={theme.colors.lavender}>
          Incoming radio wave
        </AppText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label={walkie.incomingActive ? 'Stop incoming' : 'Preview incoming'}
          variant="outline"
          fullWidth={false}
          onPress={() => setIncomingWalkie(!walkie.incomingActive)}
        />
        <AppButton
          label={walkie.silentModeBanner ? 'Ringer on' : 'Silent banner'}
          variant="secondary"
          fullWidth={false}
          onPress={() => setSilentWalkie(!walkie.silentModeBanner)}
        />
      </View>
    </LabCard>
  );
}
