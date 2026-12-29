import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { createSound } from 'react-native-nitro-sound';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';

type Sound = ReturnType<typeof createSound>;

interface SnapVoicePillProps {
  /** Local file uri (composer preview) or signed remote url (bubble). */
  uri: string;
  durationMs: number;
  waveform: number[];
  /** Ink for bars/duration; pass the bubble's text color for contrast. */
  inkColor?: string;
  /** Play button colours, for bubbles that are already the primary colour. */
  buttonColor?: string;
  buttonInkColor?: string;
}

const FALLBACK_BARS = 24;

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * WhatsApp-style voice note player attached to a snap: play/pause circle,
 * waveform bars that fill as playback advances, and the clip duration.
 * Owns a dedicated sound instance so Listen Together playback is untouched.
 */
export function SnapVoicePill({
  uri,
  durationMs,
  waveform,
  inkColor,
  buttonColor,
  buttonInkColor,
}: SnapVoicePillProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const soundRef = useRef<Sound | null>(null);
  const startedRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);

  const instance = useCallback((): Sound => {
    if (!soundRef.current) {
      const sound = createSound();
      sound.setSubscriptionDuration(0.1);
      sound.addPlayBackListener(meta => {
        setPositionMs(meta.currentPosition);
      });
      sound.addPlaybackEndListener(() => {
        setPlaying(false);
        setPositionMs(0);
        startedRef.current = false;
      });
      soundRef.current = sound;
    }
    return soundRef.current;
  }, []);

  useEffect(() => {
    return () => {
      const sound = soundRef.current;
      if (sound) {
        sound.removePlayBackListener();
        sound.removePlaybackEndListener();
        sound.stopPlayer().catch(() => undefined);
      }
    };
  }, []);

  const toggle = async () => {
    const sound = instance();
    try {
      if (playing) {
        await sound.pausePlayer();
        setPlaying(false);
      } else if (startedRef.current) {
        await sound.resumePlayer();
        setPlaying(true);
      } else {
        await sound.startPlayer(uri);
        startedRef.current = true;
        setPlaying(true);
      }
    } catch {
      setPlaying(false);
    }
  };

  const ink = inkColor ?? theme.colors.text;
  const buttonInk = buttonInkColor ?? theme.colors.onPrimary;
  const totalMs = durationMs > 0 ? durationMs : 1;
  const playedFraction = Math.min(1, positionMs / totalMs);
  const bars =
    waveform.length > 0
      ? waveform
      : Array.from(
          { length: FALLBACK_BARS },
          (_, index) => 0.4 + 0.3 * Math.sin(index * 1.7),
        );

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('voicePill.playA11y')}
        onPress={() => void toggle()}
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: buttonColor ?? theme.colors.primary,
        }}
      >
        {playing ? (
          <View style={{ flexDirection: 'row', gap: 3 }}>
            <View
              style={{
                width: 4,
                height: 14,
                borderRadius: 2,
                backgroundColor: buttonInk,
              }}
            />
            <View
              style={{
                width: 4,
                height: 14,
                borderRadius: 2,
                backgroundColor: buttonInk,
              }}
            />
          </View>
        ) : (
          <AppText color={buttonInk} style={{ fontSize: 15, lineHeight: 18 }}>
            {'▶'}
          </AppText>
        )}
      </Pressable>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          height: 28,
        }}
      >
        {bars.map((bar, index) => {
          const played = (index + 1) / bars.length <= playedFraction;
          return (
            <View
              key={index}
              style={{
                // Flex so the bars always fit the pill width (inside the
                // 160dp photo width in bubbles) instead of overflowing.
                flex: 1,
                minWidth: 2,
                borderRadius: 1.5,
                height: 6 + Math.min(1, Math.max(0, bar)) * 20,
                backgroundColor: played ? ink : `${ink}55`,
              }}
            />
          );
        })}
      </View>
      <AppText
        variant="caption"
        color={ink}
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {formatDuration(durationMs)}
      </AppText>
    </View>
  );
}
