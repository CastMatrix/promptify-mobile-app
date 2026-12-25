import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppText,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { SplitPhotograph } from '../components/SplitPhotograph';
import { setSplitSnapVault } from '../api/splitSnapApi';
import {
  splitSnapKeys,
  useSplitSnapTimeline,
  useSplitSnapVault,
} from '../hooks/useSplitSnap';
import { splitSnapWeekKey, type SplitSnapMemoryView } from '../model/splitSnap';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';

function MemoryCard({
  item,
  partnerName,
  onToggle,
}: {
  item: SplitSnapMemoryView;
  partnerName: string;
  onToggle: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <SoftCard>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {item.challengeDate}
        {item.anniversary ? ` · ${t('splitSnap.anniversary')}` : ''}
      </AppText>
      <AppText variant="label">{t(`splitSnap.themes.${item.themeId}`)}</AppText>
      <SplitPhotograph
        yourUrl={item.yourPhotoUrl}
        partnerUrl={item.partnerPhotoUrl}
        partnerName={partnerName}
        partnerSealed={false}
      />
      <Pressable accessibilityRole="button" onPress={onToggle}>
        <AppText color={theme.colors.primary}>
          {item.favorited
            ? t('splitSnap.savedVault')
            : t('splitSnap.saveVault')}
        </AppText>
      </Pressable>
    </SoftCard>
  );
}

/** Shared history of completed Split Snaps, or the caller's saved vault. */
export function SplitSnapTimelineScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const route =
    useRoute<
      RouteProp<CoupleStackParamList, 'SplitSnapTimeline' | 'SplitSnapVault'>
    >();
  const vaultOnly = route.name === 'SplitSnapVault';
  const partner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;

  const timelineQuery = useSplitSnapTimeline();
  const vaultQuery = useSplitSnapVault();
  const query = vaultOnly ? vaultQuery : timelineQuery;
  const items = useMemo(() => query.data?.items ?? [], [query.data?.items]);

  const vaultMutation = useMutation({
    mutationFn: (input: { memoryId: string; saved: boolean }) =>
      setSplitSnapVault(input.memoryId, input.saved),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: splitSnapKeys.view });
      void queryClient.invalidateQueries({ queryKey: splitSnapKeys.timeline });
      void queryClient.invalidateQueries({ queryKey: splitSnapKeys.vault });
    },
    onError: error => {
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('splitSnap.errorFallback'),
      );
    },
  });

  const weeks = useMemo(() => {
    const groups = new Map<string, SplitSnapMemoryView[]>();
    for (const item of items) {
      const key = splitSnapWeekKey(item.challengeDate);
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return [...groups.entries()];
  }, [items]);

  const anniversaries = items.filter(item => item.anniversary);

  return (
    <PlayFrame
      kicker={t('play.tiles.splitSnap.title')}
      title={
        vaultOnly ? t('splitSnap.vaultTitle') : t('splitSnap.timelineTitle')
      }
    >
      {query.isError ? (
        <SoftCard>
          <AppButton
            label={t('common.retry')}
            variant="outline"
            onPress={() => {
              void query.refetch();
            }}
          />
        </SoftCard>
      ) : null}

      {!query.isLoading && items.length === 0 ? (
        <SoftCard>
          <AppText color={theme.colors.textSecondary}>
            {vaultOnly
              ? t('splitSnap.vaultEmpty')
              : t('splitSnap.timelineEmpty')}
          </AppText>
        </SoftCard>
      ) : null}

      {!vaultOnly && anniversaries.length > 0 ? (
        <View style={{ gap: theme.spacing.md }}>
          <AppText variant="label">{t('splitSnap.anniversaryTitle')}</AppText>
          {anniversaries.map(item => (
            <MemoryCard
              key={`anniversary-${item.id}`}
              item={item}
              partnerName={displayPartner}
              onToggle={() =>
                vaultMutation.mutate({
                  memoryId: item.id,
                  saved: !item.favorited,
                })
              }
            />
          ))}
        </View>
      ) : null}

      {weeks.map(([week, group]) => (
        <View key={week} style={{ gap: theme.spacing.md }}>
          {!vaultOnly ? (
            <AppText variant="label">
              {t('splitSnap.weekOf', { date: week })}
            </AppText>
          ) : null}
          {group.map(item => (
            <MemoryCard
              key={item.id}
              item={item}
              partnerName={displayPartner}
              onToggle={() =>
                vaultMutation.mutate({
                  memoryId: item.id,
                  saved: !item.favorited,
                })
              }
            />
          ))}
        </View>
      ))}
    </PlayFrame>
  );
}
