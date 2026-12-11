import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../../couple/components/PlayFrame';
import { completeRecord } from '../api/vinylApi';
import { RecordTurntable } from '../components/RecordTurntable';
import { RevealCard } from '../components/RevealCard';
import { useListenTogether } from '../hooks/useListenTogether';
import { clock, useLivePosition } from '../hooks/useLivePosition';
import { storeRecord, useRecord } from '../hooks/useVinylRecords';
import { findTrack, firstTrackOn } from '../model/playback';
import type { VinylRecord, VinylSide } from '../model/types';

type Props = NativeStackScreenProps<CoupleStackParamList, 'RecordPlayer'>;

function PresenceBanner({
  together,
  shared,
  connected,
}: {
  together: boolean;
  shared: boolean;
  connected: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  if (!shared) {
    return null;
  }
  const text = together
    ? t('vinyl.listeningTogether')
    : connected
    ? t('vinyl.listenTogetherOn')
    : t('vinyl.playingLocal');
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
        borderRadius: theme.radius.pill,
        alignSelf: 'flex-start',
        backgroundColor: together ? theme.colors.primary : theme.colors.surface,
        borderWidth: 1,
        borderColor: together ? theme.colors.primary : theme.colors.border,
      }}
    >
      <AppText
        variant="label"
        color={together ? theme.colors.onPrimary : theme.colors.textSecondary}
      >
        {together ? `♥ ${text}` : text}
      </AppText>
    </View>
  );
}

function Player({ record }: { record: VinylRecord }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const client = useQueryClient();
  const [cued, setCued] = useState<{ side: VinylSide; trackId: string | null }>(
    () => ({
      side: record.sides.A.length > 0 ? 'A' : 'B',
      trackId:
        firstTrackOn(record, record.sides.A.length > 0 ? 'A' : 'B')?.id ?? null,
    }),
  );

  const onFinished = useCallback(
    (finished: VinylRecord) => {
      if (finished.direction !== 'received' || finished.completedAt) {
        return;
      }
      completeRecord(finished.id)
        .then(next => storeRecord(client, next))
        .catch(() => undefined);
    },
    [client],
  );

  const deck = useListenTogether(record, onFinished);
  const { state } = deck;
  const side = state?.side ?? cued.side;
  const trackId = state?.trackId ?? cued.trackId;
  const track = findTrack(record, trackId);
  const durationMs = track?.durationMs ?? 0;
  const position = useLivePosition(state, durationMs);
  const sideTracks = record.sides[side];
  const onRecord = state !== null && state.status !== 'stopped';

  const flipTo = (next: VinylSide) => {
    const first = firstTrackOn(record, next);
    setCued({ side: next, trackId: first?.id ?? null });
    if (first) {
      // Switching sides starts that side playing right away, like
      // tapping its first track; the partner's deck flips along.
      deck.play(first.id, 0);
    } else if (state) {
      deck.flip(next);
    }
  };

  const chooseTrack = (id: string) => {
    const selected = findTrack(record, id);
    if (!selected) {
      return;
    }
    // Tapping any track plays it right away (the deck flips to its
    // side too); playback then continues through the rest of the
    // record, across the flip from side A to side B.
    deck.play(id, 0);
    setCued({ side: selected.side, trackId: id });
  };

  const drop = (positionMs: number) => {
    if (track) {
      deck.play(track.id, positionMs);
    }
  };

  const lift = () => {
    if (onRecord) {
      deck.stop();
    }
  };

  const reveal = record.reveal;
  const showReveal =
    reveal !== null &&
    !reveal.locked &&
    (reveal.message !== null || reveal.photoUrl !== null) &&
    (deck.ending === 'finished' || record.completedAt !== null);

  const caption = !track
    ? t('vinyl.sideEmpty', { side })
    : state?.status === 'playing'
    ? t('vinyl.playingCaption', {
        title: track.title,
        position: clock(position),
        duration: clock(durationMs),
      })
    : state?.status === 'paused'
    ? t('vinyl.pausedCaption', {
        title: track.title,
        position: clock(position),
      })
    : t('vinyl.dragHint');

  return (
    <>
      <PresenceBanner
        together={deck.together}
        shared={deck.shared}
        connected={deck.connected}
      />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {(['A', 'B'] as const).map(option => {
          const selected = option === side;
          const empty = record.sides[option].length === 0;
          const disabled = empty || selected;
          return (
            <Pressable
              key={option}
              accessibilityRole="tab"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => flipTo(option)}
              style={{
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                borderRadius: theme.radius.pill,
                backgroundColor: selected
                  ? record.labelColor
                  : theme.colors.surface,
                borderWidth: 1,
                borderColor: selected ? record.labelColor : theme.colors.border,
                opacity: empty ? 0.45 : 1,
              }}
            >
              <AppText
                variant="label"
                color={selected ? '#FFF8EC' : theme.colors.text}
              >
                {t('vinyl.sideLabel', { side: option })}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <RecordTurntable
        label={{
          color: record.labelColor,
          text: record.labelText ?? record.title,
          photoUrl: record.coverPhotoUrl,
        }}
        side={side}
        state={state && state.trackId === track?.id ? state : null}
        durationMs={durationMs}
        canPlay={track !== null}
        together={deck.together}
        heartColor={theme.colors.primary}
        onDrop={drop}
        onGrab={deck.pause}
        onLift={lift}
      />
      <AppText
        variant="caption"
        color={theme.colors.textSecondary}
        align="center"
      >
        {caption}
      </AppText>
      {deck.partnerNotice ? (
        <AppText variant="label" color={theme.colors.primary} align="center">
          {deck.partnerNotice}
        </AppText>
      ) : null}
      <View style={{ gap: theme.spacing.xs }}>
        {sideTracks.length === 0 ? (
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('vinyl.sideEmpty', { side })}
          </AppText>
        ) : (
          sideTracks.map(item => {
            const selected = item.id === trackId;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => chooseTrack(item.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.md,
                  backgroundColor: selected
                    ? theme.colors.surface
                    : 'transparent',
                  borderWidth: 1,
                  borderColor: selected
                    ? record.labelColor
                    : theme.colors.border,
                }}
              >
                <AppText variant="body" style={{ flex: 1 }} numberOfLines={1}>
                  {`${item.position}. ${item.title}`}
                </AppText>
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {clock(item.durationMs)}
                </AppText>
              </Pressable>
            );
          })
        )}
      </View>
      {showReveal && reveal ? (
        <RevealCard
          reveal={reveal}
          fromName={record.direction === 'received' ? record.from.name : null}
        />
      ) : null}
    </>
  );
}

export function RecordPlayerScreen({ route }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const recordQuery = useRecord(route.params.recordId);
  const record = recordQuery.data;

  if (!record) {
    return (
      <PlayFrame kicker={t('vinyl.kicker')} title={t('vinyl.yourRecord')}>
        {recordQuery.isError ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="body" color={theme.colors.textSecondary}>
              {t('vinyl.unavailable')}
            </AppText>
            <AppButton
              label={t('common.retry')}
              variant="outline"
              onPress={() => {
                recordQuery.refetch().catch(() => undefined);
              }}
            />
          </View>
        ) : (
          <ActivityIndicator color={theme.colors.primary} />
        )}
      </PlayFrame>
    );
  }

  const kicker =
    record.status === 'draft'
      ? t('vinyl.draftPreview')
      : record.direction === 'received'
      ? t('vinyl.fromPartner', { name: record.from.name })
      : t('vinyl.madeByYou');

  return (
    <PlayFrame kicker={kicker} title={record.title}>
      <Player record={record} />
    </PlayFrame>
  );
}
