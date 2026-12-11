import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { VoiceNote } from '../model/types';

const MAX_SECONDS = 10;
const MIN_SECONDS = 5;

function clock(seconds: number): string {
  return `0:${String(Math.min(MAX_SECONDS, Math.floor(seconds))).padStart(
    2,
    '0',
  )}`;
}

const PLACEHOLDER = [
  0.4, 0.7, 0.5, 0.9, 0.3, 0.6, 0.8, 0.45, 0.7, 0.55, 0.35, 0.8,
];

function nextBar(): number {
  return 0.25 + Math.random() * 0.75;
}

export function VoiceStickerRecorder({
  onAttach,
}: {
  onAttach: (note: VoiceNote) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [waveform, setWaveform] = useState<number[]>([]);
  const [draft, setDraft] = useState<VoiceNote | null>(null);
  const waveformRef = useRef<number[]>([]);
  waveformRef.current = waveform;

  const finish = useCallback((durationSec: number, bars: number[]) => {
    setDraft({
      id: `voice-${Date.now()}`,
      durationSec,
      createdAt: new Date().toISOString(),
      waveform: bars.length > 0 ? bars : PLACEHOLDER,
    });
  }, []);

  useEffect(() => {
    if (!recording) {
      return undefined;
    }
    const timer = setInterval(() => {
      setElapsed(value => {
        const next = Math.min(MAX_SECONDS, Math.round((value + 0.1) * 10) / 10);
        if (next >= MAX_SECONDS) {
          setRecording(false);
          finish(MAX_SECONDS, waveformRef.current);
        }
        return next;
      });
      setWaveform(bars => [...bars, nextBar()].slice(-28));
    }, 100);
    return () => clearInterval(timer);
  }, [finish, recording]);

  const ready = draft !== null && draft.durationSec >= MIN_SECONDS;

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="label">{t('voiceSticker.heading')}</AppText>
      <AppText variant="title">
        {clock(recording ? elapsed : draft?.durationSec ?? 0)}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 3,
          height: 36,
        }}
      >
        {(waveform.length > 0 ? waveform : PLACEHOLDER).map((bar, index) => (
          <View
            key={`bar-${index}`}
            style={{
              width: 4,
              height: Math.max(6, Math.round(bar * 36)),
              borderRadius: 2,
              backgroundColor: recording
                ? theme.colors.primary
                : theme.colors.lavender,
            }}
          />
        ))}
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {ready ? t('voiceSticker.readyText') : t('voiceSticker.recordHint')}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label={
            recording
              ? t('voiceSticker.stopButton')
              : t('voiceSticker.recordButton')
          }
          fullWidth={false}
          onPress={() => {
            if (recording) {
              setRecording(false);
              finish(Math.round(elapsed * 10) / 10, waveform);
              return;
            }
            setDraft(null);
            setElapsed(0);
            setWaveform([]);
            setRecording(true);
          }}
        />
        <AppButton
          label={t('voiceSticker.reRecordButton')}
          variant="ghost"
          fullWidth={false}
          disabled={recording || draft === null}
          onPress={() => {
            setDraft(null);
            setElapsed(0);
            setWaveform([]);
          }}
        />
        <AppButton
          label={t('voiceSticker.attachButton')}
          variant="secondary"
          fullWidth={false}
          disabled={!ready || recording}
          onPress={() => {
            if (draft) {
              onAttach(draft);
            }
          }}
        />
      </View>
    </View>
  );
}
