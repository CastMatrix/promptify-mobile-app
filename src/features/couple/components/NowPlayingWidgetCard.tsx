import { useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../localization/formatting';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../store/useCoupleStore';

function clock(total: number): string {
  const seconds = Math.max(0, Math.floor(total));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function NowPlayingWidgetCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const partner = useCoupleStore(state => state.partner);
  const track = useCoupleStore(state => state.nowPlaying);
  const togglePreview = useCoupleStore(state => state.togglePreview);
  const tickPreview = useCoupleStore(state => state.tickPreview);
  const addToSharedPlaylist = useCoupleStore(
    state => state.addToSharedPlaylist,
  );
  const progress =
    track.durationSec === 0
      ? 0
      : Math.min(1, track.progressSec / track.durationSec);

  useEffect(() => {
    if (!track.isPlayingPreview) {
      return undefined;
    }
    const timer = setInterval(() => {
      tickPreview();
    }, 1000);
    const stop = setTimeout(() => togglePreview(false), 30_000);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [tickPreview, togglePreview, track.isPlayingPreview]);

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.mode === 'dark' ? '#1E2A3A' : '#F3F7FF',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="label">{`${partner} is listening`}</AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.lavender,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="label" align="center" color="#2C2420">
            {track.albumArtLabel}
          </AppText>
        </View>
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <AppText variant="title">{track.trackTitle}</AppText>
          <AppText color={theme.colors.textSecondary}>{track.artist}</AppText>
        </View>
      </View>
      <View
        accessibilityRole="progressbar"
        style={{
          height: 8,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.border,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${Math.round(progress * 100)}%`,
            height: '100%',
            backgroundColor: theme.colors.primary,
          }}
        />
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('widgets.preview30s', {
          position: clock(track.progressSec),
          duration: clock(track.durationSec),
        })}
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
            track.isPlayingPreview
              ? t('widgets.pausePreview')
              : t('widgets.playPreview')
          }
          fullWidth={false}
          onPress={() => togglePreview(!track.isPlayingPreview)}
        />
        <AppButton
          label={
            track.addedToSharedPlaylist
              ? t('widgets.addedCheck')
              : t('widgets.addToPlaylist')
          }
          variant="secondary"
          fullWidth={false}
          disabled={track.addedToSharedPlaylist}
          onPress={addToSharedPlaylist}
        />
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('widgets.playlistCount', {
          count: formatNumber(track.sharedPlaylistCount),
        })}
      </AppText>
    </View>
  );
}
