import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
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
import { vinylAudio } from '../audio/vinylAudio';
import { voiceRecorder, type VoiceClip } from '../audio/voiceRecorder';
import { clock } from '../hooks/useLivePosition';
import type { VinylSide } from '../model/types';

const MIN_CLIP_MS = 1000;

export interface RecordedTrack {
  side: VinylSide;
  title: string;
  clip: VoiceClip;
}

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : i18n.t('vinyl.micBusy');
}

export function VoiceTrackRecorder({
  sidesOpen,
  maxDurationMs,
  saving,
  onSave,
}: {
  sidesOpen: Record<VinylSide, boolean>;
  maxDurationMs: number;
  saving: boolean;
  onSave: (track: RecordedTrack) => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [clip, setClip] = useState<VoiceClip | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [title, setTitle] = useState('');
  const [side, setSide] = useState<VinylSide>(sidesOpen.A ? 'A' : 'B');
  const [error, setError] = useState<string | null>(null);
  const stopping = useRef(false);

  useEffect(() => {
    if (!sidesOpen[side] && sidesOpen[side === 'A' ? 'B' : 'A']) {
      setSide(side === 'A' ? 'B' : 'A');
    }
  }, [side, sidesOpen]);

  useEffect(
    () => () => {
      voiceRecorder.cancel().catch(() => undefined);
      vinylAudio.stop().catch(() => undefined);
    },
    [],
  );

  useEffect(
    () =>
      vinylAudio.onEnd(() => {
        setPreviewing(false);
      }),
    [],
  );

  const stop = async () => {
    if (stopping.current) {
      return;
    }
    stopping.current = true;
    try {
      const next = await voiceRecorder.stop();
      setRecording(false);
      if (next.durationMs < MIN_CLIP_MS) {
        setError(t('vinyl.tooShort'));
        return;
      }
      setClip(next);
    } catch (cause) {
      setRecording(false);
      setError(errorText(cause));
    } finally {
      stopping.current = false;
    }
  };

  useEffect(() => {
    if (recording && elapsed >= maxDurationMs) {
      stop().catch(() => undefined);
    }
  });

  const start = async () => {
    setError(null);
    setClip(null);
    setElapsed(0);
    try {
      await voiceRecorder.start(setElapsed);
      setRecording(true);
    } catch (cause) {
      setError(errorText(cause));
    }
  };

  const togglePreview = async () => {
    if (!clip) {
      return;
    }
    if (previewing) {
      await vinylAudio.stop();
      setPreviewing(false);
      return;
    }
    setPreviewing(true);
    await vinylAudio.playFrom(clip.uri, 0).catch(() => setPreviewing(false));
  };

  const save = async () => {
    if (!clip) {
      return;
    }
    // Stopping a preview must never abort the save silently.
    await vinylAudio.stop().catch(() => undefined);
    setPreviewing(false);
    try {
      await onSave({
        side,
        title: title.trim() || t('vinyl.defaultTrackTitle'),
        clip,
      });
      setClip(null);
      setTitle('');
      setElapsed(0);
    } catch (cause) {
      setError(errorText(cause));
    }
  };

  const noRoom = !sidesOpen.A && !sidesOpen.B;

  return (
    <SoftCard>
      <AppText variant="bodyStrong">{t('vinyl.recorderHeading')}</AppText>
      {noRoom ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('vinyl.bothSidesFull')}
        </AppText>
      ) : (
        <>
          <View style={{ alignItems: 'center', gap: theme.spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                recording ? t('vinyl.stopRecording') : t('vinyl.startRecording')
              }
              disabled={saving}
              onPress={() => {
                (recording ? stop() : start()).catch(() => undefined);
              }}
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: recording
                  ? theme.colors.error
                  : theme.colors.primary,
              }}
            >
              <View
                style={{
                  width: recording ? 24 : 28,
                  height: recording ? 24 : 28,
                  borderRadius: recording ? 4 : 14,
                  backgroundColor: theme.colors.onPrimary,
                }}
              />
            </Pressable>
            <AppText variant="label" accessibilityLiveRegion="polite">
              {recording
                ? t('vinyl.recordingOf', {
                    elapsed: clock(elapsed),
                    max: clock(maxDurationMs),
                  })
                : clip
                ? t('vinyl.recorded', { duration: clock(clip.durationMs) })
                : t('vinyl.tapToRecord')}
            </AppText>
          </View>
          {clip ? (
            <View style={{ gap: theme.spacing.md }}>
              <AppButton
                label={
                  previewing ? t('vinyl.stopPreview') : t('vinyl.listenBack')
                }
                variant="outline"
                onPress={() => {
                  togglePreview().catch(() => undefined);
                }}
              />
              <AppInput
                label={t('vinyl.trackName')}
                placeholder={t('vinyl.trackNamePlaceholder')}
                maxLength={60}
                value={title}
                onChangeText={setTitle}
              />
              <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                {(['A', 'B'] as const).map(option => {
                  const selected = option === side;
                  const open = sidesOpen[option];
                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="radio"
                      accessibilityState={{ selected, disabled: !open }}
                      disabled={!open}
                      onPress={() => setSide(option)}
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        paddingVertical: theme.spacing.sm,
                        borderRadius: theme.radius.md,
                        borderWidth: 1,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.border,
                        backgroundColor: selected
                          ? theme.colors.primary
                          : theme.colors.surface,
                        opacity: open ? 1 : 0.5,
                      }}
                    >
                      <AppText
                        variant="label"
                        color={
                          selected ? theme.colors.onPrimary : theme.colors.text
                        }
                      >
                        {open
                          ? t('vinyl.sideLabel', { side: option })
                          : t('vinyl.sideFull', { side: option })}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
              <AppButton
                label={t('vinyl.pressOntoSide', { side })}
                loading={saving}
                onPress={() => {
                  save().catch(() => undefined);
                }}
              />
            </View>
          ) : null}
        </>
      )}
      {error ? (
        <AppText variant="caption" color={theme.colors.error}>
          {error}
        </AppText>
      ) : null}
    </SoftCard>
  );
}
