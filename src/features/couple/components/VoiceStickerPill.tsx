import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { VoiceNote } from '../model/types';

function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `0:${String(whole).padStart(2, '0')}`;
}

export function VoiceStickerPill({ note }: { note: VoiceNote }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const started = Date.now();
    const timer = setInterval(() => {
      const next = (Date.now() - started) / (note.durationSec * 1000);
      if (next >= 1) {
        setProgress(0);
        setPlaying(false);
        return;
      }
      setProgress(next);
    }, 80);
    return () => clearInterval(timer);
  }, [note.durationSec, playing]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('voicePill.playA11y', {
        duration: clock(note.durationSec),
      })}
      onPress={() => {
        setProgress(0);
        setPlaying(true);
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        minHeight: 36,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.colors.lavender,
      }}
    >
      <AppText variant="label" color="#2C2420">
        {playing ? '▶' : '🎙'}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 2,
          height: 18,
          flexShrink: 1,
        }}
      >
        {note.waveform.map((bar, index) => {
          const played = index / note.waveform.length <= progress;
          return (
            <View
              key={`${note.id}-${index}`}
              style={{
                width: 3,
                height: Math.max(4, Math.round(bar * 18)),
                borderRadius: 2,
                backgroundColor: played ? '#2C2420' : 'rgba(44,36,32,0.35)',
              }}
            />
          );
        })}
      </View>
      <AppText variant="caption" color="#2C2420">
        {clock(playing ? progress * note.durationSec : note.durationSec)}
      </AppText>
    </Pressable>
  );
}
