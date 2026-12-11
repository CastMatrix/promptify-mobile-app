import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import i18n from '../../../localization/i18n';
import {
  AppButton,
  AppInput,
  AppText,
  AppTextArea,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../../couple/components/PlayFrame';
import { SoftCard } from '../../couple/components/SoftCard';
import {
  addTrack,
  createRecord,
  deleteRecord,
  removeTrack,
  sendRecord,
  updateRecord,
  uploadMedia,
} from '../api/vinylApi';
import { VOICE_CONTENT_TYPE } from '../audio/voiceRecorder';
import {
  VoiceTrackRecorder,
  type RecordedTrack,
} from '../components/VoiceTrackRecorder';
import { clock } from '../hooks/useLivePosition';
import {
  storeRecord,
  usePartnerHome,
  useRecord,
  vinylKeys,
} from '../hooks/useVinylRecords';
import { formatNumber } from '../../../localization/formatting';
import { pickPhoto, type PickedPhoto } from '../media/pickPhoto';
import { LABEL_COLORS, useVinylLimits } from '../model/limits';
import type { VinylRecord, VinylSide } from '../model/types';

type Props = NativeStackScreenProps<CoupleStackParamList, 'RecordComposer'>;
type Busy = 'label' | 'track' | 'reveal' | 'send' | 'delete' | null;

function failure(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : i18n.t('vinyl.saveFailed');
}

function PhotoField({
  label,
  hint,
  photoUri,
  onPick,
  onClear,
}: {
  label: string;
  hint: string;
  photoUri: string | null;
  onPick: () => void;
  onClear: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          photoUri
            ? t('vinyl.changePhoto', { label })
            : t('vinyl.addPhoto', { label })
        }
        onPress={onPick}
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.background,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={{ width: 64, height: 64 }} />
        ) : (
          <AppText variant="title" color={theme.colors.textSecondary}>
            +
          </AppText>
        )}
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {hint}
        </AppText>
      </View>
      {photoUri ? (
        <AppButton
          label={t('vinyl.remove')}
          variant="ghost"
          size="sm"
          fullWidth={false}
          onPress={onClear}
        />
      ) : null}
    </View>
  );
}

function SideList({
  record,
  side,
  maxTracks,
  disabled,
  onRemove,
}: {
  record: VinylRecord;
  side: VinylSide;
  maxTracks: number;
  disabled: boolean;
  onRemove: (trackId: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tracks = record.sides[side];
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="label">
        {t('vinyl.sideCount', {
          side,
          count: formatNumber(tracks.length),
          max: formatNumber(maxTracks),
        })}
      </AppText>
      {tracks.length === 0 ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {side === 'A' ? t('vinyl.sideAEmpty') : t('vinyl.sideBEmpty')}
        </AppText>
      ) : (
        tracks.map(track => (
          <View
            key={track.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
            }}
          >
            <AppText variant="body" style={{ flex: 1 }} numberOfLines={1}>
              {`${track.position}. ${track.title}`}
            </AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {clock(track.durationMs)}
            </AppText>
            <AppButton
              label={t('vinyl.remove')}
              variant="ghost"
              size="sm"
              fullWidth={false}
              disabled={disabled}
              accessibilityLabel={t('vinyl.removeTrackTitle', {
                title: track.title,
              })}
              onPress={() => onRemove(track.id)}
            />
          </View>
        ))
      )}
    </View>
  );
}

export function RecordComposerScreen({ route, navigation }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const client = useQueryClient();
  const limits = useVinylLimits();
  const { home } = usePartnerHome();
  const [recordId, setRecordId] = useState(route.params.recordId);
  const recordQuery = useRecord(recordId);
  const record = recordQuery.data;

  const [title, setTitle] = useState('');
  const [labelText, setLabelText] = useState('');
  const [labelColor, setLabelColor] = useState<string>(LABEL_COLORS[0]);
  const [cover, setCover] = useState<PickedPhoto | null>(null);
  const [revealMessage, setRevealMessage] = useState('');
  const [revealPhoto, setRevealPhoto] = useState<PickedPhoto | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const filledFrom = useRef<string | null>(null);

  useEffect(() => {
    if (!record || filledFrom.current === record.id) {
      return;
    }
    filledFrom.current = record.id;
    setTitle(record.title);
    setLabelText(record.labelText ?? '');
    setLabelColor(record.labelColor);
    setRevealMessage(record.reveal?.message ?? '');
  }, [record]);

  const run = async (kind: Exclude<Busy, null>, work: () => Promise<void>) => {
    setBusy(kind);
    try {
      await work();
    } catch (error) {
      toast.show(failure(error));
    } finally {
      setBusy(null);
    }
  };

  const keep = (next: VinylRecord) => {
    storeRecord(client, next);
    if (next.id !== recordId) {
      setRecordId(next.id);
      navigation.setParams({ recordId: next.id });
    }
  };

  const choosePhoto = async (set: (photo: PickedPhoto) => void) => {
    try {
      const photo = await pickPhoto();
      if (photo) {
        set(photo);
      }
    } catch (error) {
      toast.show(failure(error));
    }
  };

  const saveLabel = () =>
    run('label', async () => {
      const coverPhotoKey = cover
        ? await uploadMedia({
            purpose: 'cover-photo',
            fileUri: cover.uri,
            contentType: cover.contentType,
          })
        : undefined;
      const fields = {
        title: title.trim(),
        labelColor,
        labelText: labelText.trim() || null,
        ...(coverPhotoKey ? { coverPhotoKey } : {}),
      };
      keep(
        record
          ? await updateRecord(record.id, fields)
          : await createRecord(fields),
      );
      setCover(null);
    });

  const clearCover = () => {
    if (cover) {
      setCover(null);
      return;
    }
    if (record?.coverPhotoUrl) {
      run('label', async () =>
        keep(await updateRecord(record.id, { coverPhotoKey: null })),
      ).catch(() => undefined);
    }
  };

  const saveTrack = async ({
    side,
    title: trackTitle,
    clip,
  }: RecordedTrack) => {
    if (!record) {
      return;
    }
    setBusy('track');
    try {
      const audioKey = await uploadMedia({
        purpose: 'track-audio',
        fileUri: clip.uri,
        contentType: VOICE_CONTENT_TYPE,
      });
      keep(
        await addTrack(record.id, {
          side,
          title: trackTitle,
          audioKey,
          durationMs: clip.durationMs,
        }),
      );
      toast.show(t('vinyl.trackAdded', { side }));
    } catch (error) {
      // Surface the failure loudly, then rethrow so the recorder keeps
      // the clip (and shows its inline error) instead of discarding it.
      toast.show(failure(error));
      throw error;
    } finally {
      setBusy(null);
    }
  };

  const dropTrack = (trackId: string) => {
    if (!record) {
      return;
    }
    const track = [...record.sides.A, ...record.sides.B].find(
      candidate => candidate.id === trackId,
    );
    void (async () => {
      const agreed = await confirm({
        title: t('vinyl.removeVoiceTitle'),
        message: track
          ? t('vinyl.removeVoiceBody', { title: track.title })
          : t('vinyl.removeVoiceBodyGeneric'),
        confirmLabel: t('vinyl.remove'),
        destructive: true,
      });
      if (agreed) {
        run('track', async () =>
          keep(await removeTrack(record.id, trackId)),
        ).catch(() => undefined);
      }
    })();
  };

  const saveReveal = () =>
    run('reveal', async () => {
      if (!record) {
        return;
      }
      const revealPhotoKey = revealPhoto
        ? await uploadMedia({
            purpose: 'reveal-photo',
            fileUri: revealPhoto.uri,
            contentType: revealPhoto.contentType,
          })
        : undefined;
      keep(
        await updateRecord(record.id, {
          revealMessage: revealMessage.trim() || null,
          ...(revealPhotoKey ? { revealPhotoKey } : {}),
        }),
      );
      setRevealPhoto(null);
      toast.show(t('vinyl.surpriseSaved'));
    });

  const clearRevealPhoto = () => {
    if (revealPhoto) {
      setRevealPhoto(null);
      return;
    }
    if (record?.reveal?.photoUrl) {
      run('reveal', async () =>
        keep(await updateRecord(record.id, { revealPhotoKey: null })),
      ).catch(() => undefined);
    }
  };

  const send = () =>
    run('send', async () => {
      if (!record) {
        return;
      }
      const sent = await sendRecord(record.id);
      storeRecord(client, sent);
      toast.show(t('vinyl.onItsWay'));
      navigation.replace('RecordPlayer', { recordId: sent.id });
    });

  const discard = () =>
    run('delete', async () => {
      if (record) {
        await deleteRecord(record.id);
        client.removeQueries({ queryKey: vinylKeys.record(record.id) });
        client
          .invalidateQueries({ queryKey: ['vinyl', 'records'] })
          .catch(() => undefined);
      }
      navigation.goBack();
    });

  const confirmDiscard = async () => {
    const agreed = await confirm({
      title: isSent ? t('vinyl.throwRecordTitle') : t('vinyl.throwDraftTitle'),
      message: isSent ? t('vinyl.throwSentBody') : t('vinyl.throwDraftBody'),
      confirmLabel: t('vinyl.throwAway'),
      destructive: true,
    });
    if (agreed) {
      discard().catch(() => undefined);
    }
  };

  if (recordId && recordQuery.isLoading) {
    return (
      <PlayFrame kicker={t('vinyl.kicker')} title={t('vinyl.openingDraft')}>
        <ActivityIndicator color={theme.colors.primary} />
      </PlayFrame>
    );
  }

  const isSent = record?.status === 'sent';
  const trackCount = record ? record.sides.A.length + record.sides.B.length : 0;
  const sidesOpen = {
    A: (record?.sides.A.length ?? 0) < limits.maxTracksPerSide,
    B: (record?.sides.B.length ?? 0) < limits.maxTracksPerSide,
  };
  const linked = home.data?.status === 'linked';
  const partnerName = home.data?.partnerName ?? t('vinyl.yourPartner');
  const working = busy !== null;
  const shownCover = cover?.uri ?? record?.coverPhotoUrl ?? null;
  const shownReveal = revealPhoto?.uri ?? record?.reveal?.photoUrl ?? null;

  return (
    <PlayFrame
      kicker={t('vinyl.kicker')}
      title={record ? record.title : t('vinyl.makeRecord')}
    >
      <SoftCard>
        <AppText variant="bodyStrong">{t('vinyl.labelHeading')}</AppText>
        <AppInput
          label={t('vinyl.recordName')}
          placeholder={t('vinyl.recordNamePlaceholder')}
          maxLength={60}
          value={title}
          onChangeText={setTitle}
        />
        <AppInput
          label={t('vinyl.labelText')}
          placeholder={t('vinyl.labelTextPlaceholder')}
          maxLength={40}
          value={labelText}
          onChangeText={setLabelText}
          helperText={t('vinyl.labelTextHelper')}
        />
        <View style={{ gap: theme.spacing.xs }}>
          <AppText variant="label">{t('vinyl.labelColour')}</AppText>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {LABEL_COLORS.map(color => {
              const selected = color === labelColor.toUpperCase();
              return (
                <Pressable
                  key={color}
                  accessibilityRole="radio"
                  accessibilityLabel={t('vinyl.labelColourA11y', { color })}
                  accessibilityState={{ selected }}
                  onPress={() => setLabelColor(color)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: color,
                    borderWidth: selected ? 3 : 0,
                    borderColor: theme.colors.text,
                  }}
                />
              );
            })}
          </View>
        </View>
        <PhotoField
          label={t('vinyl.coverPhotoLabel')}
          hint={t('vinyl.coverPhotoHint')}
          photoUri={shownCover}
          onPick={() => {
            choosePhoto(setCover).catch(() => undefined);
          }}
          onClear={clearCover}
        />
        <AppButton
          label={record ? t('vinyl.saveLabel') : t('vinyl.startRecord')}
          disabled={title.trim().length === 0 || working}
          loading={busy === 'label'}
          onPress={() => {
            saveLabel().catch(() => undefined);
          }}
        />
      </SoftCard>

      {record ? (
        <>
          <SoftCard>
            <AppText variant="bodyStrong">{t('vinyl.tracksTitle')}</AppText>
            <SideList
              record={record}
              side="A"
              maxTracks={limits.maxTracksPerSide}
              disabled={working}
              onRemove={dropTrack}
            />
            <SideList
              record={record}
              side="B"
              maxTracks={limits.maxTracksPerSide}
              disabled={working}
              onRemove={dropTrack}
            />
          </SoftCard>

          <VoiceTrackRecorder
            sidesOpen={sidesOpen}
            maxDurationMs={limits.maxTrackDurationMs}
            saving={busy === 'track'}
            onSave={saveTrack}
          />

          <SoftCard>
            <AppText variant="bodyStrong">{t('vinyl.surpriseHeading')}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {t('vinyl.surpriseCaption')}
            </AppText>
            <AppTextArea
              label={t('vinyl.hiddenMessage')}
              placeholder={t('vinyl.hiddenMessagePlaceholder')}
              maxLength={500}
              value={revealMessage}
              onChangeText={setRevealMessage}
            />
            <PhotoField
              label={t('vinyl.hiddenPhotoLabel')}
              hint={t('vinyl.hiddenPhotoHint')}
              photoUri={shownReveal}
              onPick={() => {
                choosePhoto(setRevealPhoto).catch(() => undefined);
              }}
              onClear={clearRevealPhoto}
            />
            <AppButton
              label={t('vinyl.saveSurprise')}
              variant="secondary"
              disabled={working}
              loading={busy === 'reveal'}
              onPress={() => {
                saveReveal().catch(() => undefined);
              }}
            />
          </SoftCard>

          <View style={{ gap: theme.spacing.sm }}>
            <AppButton
              label={t('vinyl.playFirst')}
              variant="outline"
              disabled={trackCount === 0 || working}
              onPress={() =>
                navigation.navigate('RecordPlayer', { recordId: record.id })
              }
            />
            {isSent ? null : (
              <AppButton
                label={t('vinyl.sendTo', { partner: partnerName })}
                disabled={trackCount === 0 || !linked || working}
                loading={busy === 'send'}
                onPress={() => {
                  send().catch(() => undefined);
                }}
              />
            )}
            <AppText
              variant="caption"
              color={theme.colors.textSecondary}
              align="center"
            >
              {isSent
                ? t('vinyl.sentCaption')
                : trackCount === 0
                ? t('vinyl.needTrackCaption')
                : linked
                ? t('vinyl.readyCaption')
                : t('vinyl.linkFirstCaption')}
            </AppText>
            <AppButton
              label={isSent ? t('vinyl.throwRecord') : t('vinyl.throwDraft')}
              disabled={working}
              loading={busy === 'delete'}
              onPress={() => {
                void confirmDiscard();
              }}
            />
          </View>
        </>
      ) : null}
    </PlayFrame>
  );
}
