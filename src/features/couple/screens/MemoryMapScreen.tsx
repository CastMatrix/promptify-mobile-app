import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppEmptyState,
  AppErrorState,
  AppText,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { CouplePortrait } from '../components/CouplePortrait';
import { MemoryMapCanvas } from '../components/MemoryMapCanvas';
import { MemoryMapSheet } from '../components/MemoryMapSheet';
import {
  useMemoryMapBoard,
  useMemoryMapSync,
  useMemoryMapViewport,
  useReliveDay,
} from '../hooks/useMemoryMap';
import { saveMemoryMapPrefs } from '../api/memoryMapApi';
import {
  MAP_FILTERS,
  filterMemories,
  groupTimeline,
  locatedMemories,
  type MapFilter,
  type MapMemoryView,
} from '../model/memoryMap';
import {
  metersBetween,
  padBounds,
  visibleBounds,
  type MapCamera,
} from '../model/memoryMapMath';
import { coupleName } from '../model/googleWeather';
import { useCoupleStore } from '../store/useCoupleStore';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import {
  readCurrentFix,
  requestLocationPermission,
} from '../../location/hooks/useLocationSharing';

const DEFAULT_CAMERA: MapCamera = {
  latitude: 20.5937,
  longitude: 78.9629,
  zoom: 4,
};

export function MemoryMapScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const { home } = usePartnerHome();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const displayYou = home.data?.youName ?? you;
  const displayPartner = home.data?.partnerName ?? partner;
  const [filter, setFilter] = useState<MapFilter>('all');
  const [mode, setMode] = useState<'map' | 'timeline'>('map');
  const [camera, setCamera] = useState<MapCamera>(DEFAULT_CAMERA);
  const [settledCamera, setSettledCamera] = useState<MapCamera>(DEFAULT_CAMERA);
  const [mapSize, setMapSize] = useState({ width: 1, height: 1 });
  const [sheetOpen, setSheetOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nearbyMemory, setNearbyMemory] = useState<MapMemoryView | null>(null);
  const board = useMemoryMapBoard(filter);
  useMemoryMapSync();
  const today = new Date().toISOString().slice(0, 10);
  const relive = useReliveDay(today);
  const memories = useMemo(
    () => filterMemories(board.data?.memories ?? [], filter),
    [board.data?.memories, filter],
  );
  const bounds = useMemo(() => {
    if (mapSize.width < 8 || mapSize.height < 8) {
      return null;
    }
    return padBounds(
      visibleBounds(settledCamera, mapSize.width, mapSize.height),
    );
  }, [mapSize.height, mapSize.width, settledCamera]);
  const viewport = useMemoryMapViewport(filter, mode === 'map' ? bounds : null);
  const pins = locatedMemories(
    filterMemories(viewport.data?.memories ?? memories, filter),
  );
  const timeline = groupTimeline(memories);
  const reliveMemories = filterMemories(relive.data?.memories ?? [], filter);

  useEffect(() => {
    const timer = setTimeout(() => setSettledCamera(camera), 450);
    return () => clearTimeout(timer);
  }, [camera]);

  useEffect(() => {
    if (!board.data?.nearbyReminders) {
      setNearbyMemory(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const allowed = await requestLocationPermission();
      if (!allowed || cancelled) {
        return;
      }
      const fix = await readCurrentFix();
      if (!fix || cancelled) {
        return;
      }
      const match = locatedMemories(board.data?.memories ?? []).find(
        memory => metersBetween(fix, memory) <= 150,
      );
      if (!cancelled) {
        setNearbyMemory(match ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [board.data?.memories, board.data?.nearbyReminders]);

  const openMemory = (memory: MapMemoryView) => {
    if (memory.source === 'moment' || memory.momentId) {
      navigation.navigate('SpecialMomentDetail', {
        momentId: memory.momentId ?? memory.id,
      });
      return;
    }
    navigation.navigate('MemoryMapDetail', { memoryId: memory.id });
  };

  const focusMemory = (memory: MapMemoryView) => {
    if (memory.latitude !== null && memory.longitude !== null) {
      setCamera({
        latitude: memory.latitude,
        longitude: memory.longitude,
        zoom: 12,
      });
      setMode('map');
    }
    openMemory(memory);
  };

  const toggleNearby = async (enabled: boolean) => {
    try {
      if (enabled) {
        const allowed = await requestLocationPermission();
        if (!allowed) {
          toast.show(t('memoryMap.nearbyPermission'));
          return;
        }
      }
      await saveMemoryMapPrefs(enabled);
      await client.invalidateQueries({ queryKey: ['couple', 'memory-map'] });
    } catch (error) {
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('errors.generic'),
      );
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View
        style={{
          paddingTop: insets.top + theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.sm,
          gap: theme.spacing.xs,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="headline">{t('memoryMap.title')}</AppText>
            <AppText color={theme.colors.textSecondary}>
              {t('memoryMap.subtitle')}
            </AppText>
          </View>
          <CouplePortrait
            you={displayYou}
            partner={displayPartner}
            yourPortrait={portraits[coupleName(you)]}
            partnerPortrait={portraits[coupleName(partner)]}
            yourImageUrl={home.data?.youAvatarUrl}
            partnerImageUrl={home.data?.partnerAvatarUrl}
            showEditBadge={false}
            size={36}
            ringColor={theme.colors.background}
          />
          <AppButton
            label={t('common.close')}
            variant="ghost"
            fullWidth={false}
            onPress={() => navigation.goBack()}
          />
        </View>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('memoryMap.count', { count: board.data?.counts[filter] ?? 0 })}
          </AppText>
          <AppButton
            label={t('memoryMap.settings')}
            variant="ghost"
            fullWidth={false}
            onPress={() => setSettingsOpen(open => !open)}
          />
        </View>
        {settingsOpen ? (
          <View
            style={{
              gap: theme.spacing.xs,
              padding: theme.spacing.md,
              borderRadius: theme.radius.lg,
              backgroundColor: theme.colors.surface,
            }}
          >
            <AppText variant="label">{t('memoryMap.nearbyTitle')}</AppText>
            <AppText color={theme.colors.textSecondary}>
              {t('memoryMap.nearbyBody')}
            </AppText>
            <AppButton
              label={
                board.data?.nearbyReminders
                  ? t('memoryMap.nearbyOn')
                  : t('memoryMap.nearbyOff')
              }
              variant={board.data?.nearbyReminders ? 'primary' : 'outline'}
              onPress={() =>
                void toggleNearby(!(board.data?.nearbyReminders === true))
              }
            />
          </View>
        ) : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {MAP_FILTERS.map(option => (
              <AppButton
                key={option}
                label={t(`memoryMap.filters.${option}`)}
                variant={filter === option ? 'primary' : 'outline'}
                fullWidth={false}
                onPress={() => setFilter(option)}
              />
            ))}
          </View>
        </ScrollView>
      </View>

      {board.isLoading ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: theme.spacing.xl,
          }}
        >
          <AppText>{t('memoryMap.loading')}</AppText>
        </View>
      ) : board.isError ? (
        <View style={{ flex: 1, padding: theme.spacing.lg }}>
          <AppErrorState
            title={t('memoryMap.errorTitle')}
            message={
              board.error instanceof AppError
                ? toUserMessage(board.error)
                : t('errors.generic')
            }
          />
        </View>
      ) : (
        <View
          style={{ flex: 1 }}
          onLayout={event => {
            setMapSize({
              width: event.nativeEvent.layout.width,
              height: event.nativeEvent.layout.height,
            });
          }}
        >
          {mode === 'map' ? (
            <MemoryMapCanvas
              memories={pins}
              camera={camera}
              onCamera={setCamera}
              onPressMemory={memoryId => {
                const hit = pins.find(item => item.id === memoryId);
                if (hit) {
                  openMemory(hit);
                } else {
                  navigation.navigate('MemoryMapDetail', { memoryId });
                }
              }}
            />
          ) : (
            <ScrollView
              contentContainerStyle={{
                padding: theme.spacing.lg,
                gap: theme.spacing.md,
                paddingBottom: 220,
              }}
            >
              {timeline.length === 0 ? (
                <AppEmptyState
                  title={t('memoryMap.emptyTitle')}
                  message={t('memoryMap.emptyBody')}
                />
              ) : (
                timeline.map(group => (
                  <View key={group.month} style={{ gap: theme.spacing.sm }}>
                    <AppText variant="label">{group.month}</AppText>
                    {group.memories.map(memory => (
                      <MemoryRow
                        key={memory.id}
                        memory={memory}
                        onPress={() => focusMemory(memory)}
                      />
                    ))}
                  </View>
                ))
              )}
            </ScrollView>
          )}

          <View
            style={{
              position: 'absolute',
              left: theme.spacing.md,
              right: theme.spacing.md,
              bottom: insets.bottom + theme.spacing.md,
            }}
          >
            <MemoryMapSheet expanded={sheetOpen} onExpanded={setSheetOpen}>
              {nearbyMemory ? (
                <Pressable onPress={() => focusMemory(nearbyMemory)}>
                  <AppText variant="label">{t('memoryMap.nearbyHere')}</AppText>
                  <AppText color={theme.colors.textSecondary}>
                    {nearbyMemory.title}
                  </AppText>
                </Pressable>
              ) : null}
              {reliveMemories.length > 0 ? (
                <Pressable
                  onPress={() => {
                    const first = reliveMemories[0];
                    if (first) {
                      focusMemory(first);
                    }
                  }}
                >
                  <AppText variant="label">
                    {t('memoryMap.reliveTitle')}
                  </AppText>
                  <AppText color={theme.colors.textSecondary}>
                    {relive.data?.yearsAgo
                      ? t('memoryMap.reliveYears', {
                          count: relive.data.yearsAgo,
                        })
                      : t('memoryMap.reliveToday')}
                  </AppText>
                </Pressable>
              ) : null}
              {memories.length === 0 && mode === 'map' ? (
                <AppText color={theme.colors.textSecondary}>
                  {t('memoryMap.emptyBody')}
                </AppText>
              ) : sheetOpen ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                    {memories.slice(0, 8).map(memory => (
                      <Pressable
                        key={memory.id}
                        onPress={() => focusMemory(memory)}
                        style={{ width: 72 }}
                      >
                        {memory.coverUrl ? (
                          <Image
                            source={{ uri: memory.coverUrl }}
                            style={{
                              width: 72,
                              height: 72,
                              borderRadius: theme.radius.lg,
                            }}
                          />
                        ) : (
                          <View
                            style={{
                              width: 72,
                              height: 72,
                              borderRadius: theme.radius.lg,
                              backgroundColor: theme.colors.border,
                            }}
                          />
                        )}
                        <AppText variant="caption" numberOfLines={1}>
                          {memory.title}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              ) : null}
              <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                <AppButton
                  label={
                    mode === 'map'
                      ? t('memoryMap.timeline')
                      : t('memoryMap.map')
                  }
                  variant="outline"
                  fullWidth={false}
                  onPress={() => setMode(mode === 'map' ? 'timeline' : 'map')}
                />
                <AppButton
                  label={t('memoryMap.add')}
                  fullWidth={false}
                  onPress={() => navigation.navigate('MemoryMapAdd')}
                />
                <AppButton
                  label={t('memoryMap.journey')}
                  variant="secondary"
                  fullWidth={false}
                  onPress={() => navigation.navigate('MemoryMapJourney')}
                />
              </View>
            </MemoryMapSheet>
          </View>
        </View>
      )}
    </View>
  );
}

function MemoryRow({
  memory,
  onPress,
}: {
  memory: MapMemoryView;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        gap: theme.spacing.md,
        padding: theme.spacing.md,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
      }}
    >
      {memory.coverUrl ? (
        <Image
          source={{ uri: memory.coverUrl }}
          style={{ width: 56, height: 56, borderRadius: 12 }}
        />
      ) : (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 12,
            backgroundColor: theme.colors.border,
          }}
        />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label">{memory.title}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {memory.memoryDate}
          {memory.placeName ? ` · ${memory.placeName}` : ''}
        </AppText>
        <AppText variant="caption">
          {t(`memoryMap.ownership.${memory.ownership}`)}
        </AppText>
      </View>
    </Pressable>
  );
}
