import { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import {
  useNavigation,
  type CompositeNavigationProp,
} from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { CouplePortrait } from '../components/CouplePortrait';
import { WeatherInfoCard } from '../components/weather/WeatherInfoCard';
import { QaBackdrop } from '../components/QaBackdrop';
import { WidgetBloomPopup } from '../components/WidgetBloomPopup';
import { WidgetPreviewCard } from '../components/WidgetPreviewCard';
import { moodDisplayLabel } from '../components/MoodSelector';
import { PlayTileIcon } from '../components/PlayTileIcon';
import drawIllustration from '../../../assets/images/today-draw1.png';
import snapIllustration from '../../../assets/images/today-snap1.png';
import moodIllustration from '../../../assets/images/today-mood1.png';
import mixtapeIllustration from '../../../assets/images/today-mixtape1.png';
import { coupleName } from '../model/googleWeather';
import { PREVIEW_CONDITIONS } from '../model/skyCondition';
import { useCoupleStore } from '../store/useCoupleStore';
import type { MainTabParamList } from '../../../app/navigation/navigationTypes';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useLatestReceivedMemory } from '../hooks/useMemories';
import { useActiveSky } from '../hooks/useActiveSky';
import {
  useDistanceView,
  useMyWeather,
  usePartnerWeather,
} from '../../location/hooks/useLocationSharing';
import { useBatteryView } from '../../location/hooks/useBatterySharing';
import { BatteryTogetherCard } from '../components/BatteryTogetherCard';
import { useFeature } from '../../../core/features/featureFlags';
import { isStaleLocation } from '../../location/model/geo';
import {
  formatDistanceKm as formatKmLocalized,
  formatNumber,
  formatRelativeTime,
} from '../../../localization/formatting';

export function TodayScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const insets = useSafeAreaInsets();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const online = useCoupleStore(state => state.partnerOnline);
  const together = useCoupleStore(state => state.together);
  const setTogether = useCoupleStore(state => state.setTogether);
  const distanceKm = useCoupleStore(state => state.distanceKm);
  const sky = useCoupleStore(
    state => state.skies[coupleName(state.partner)] ?? 'LIGHT_RAIN',
  );
  const partnerMood = useCoupleStore(state => state.partnerMood);
  const strokes = useCoupleStore(state => state.strokes);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [drawMenuOpen, setDrawMenuOpen] = useState(false);
  const navigation =
    useNavigation<
      CompositeNavigationProp<
        BottomTabNavigationProp<MainTabParamList, 'Today'>,
        NativeStackNavigationProp<CoupleStackParamList>
      >
    >();
  const { home } = usePartnerHome();
  const latestDoodle = useLatestReceivedMemory('doodle', home.data?.youId);
  const latestSnap = useLatestReceivedMemory('snap', home.data?.youId);
  const snapPhotoUrl = latestSnap?.snap?.photoUrl ?? null;
  const showReceivedSnap =
    snapPhotoUrl != null &&
    (latestDoodle == null ||
      (latestSnap != null && latestSnap.createdAt > latestDoodle.createdAt));
  const receivedDoodleStrokes =
    !showReceivedSnap && latestDoodle && latestDoodle.strokes.length > 0
      ? latestDoodle.strokes
      : null;
  // Real account names from the backend home; the demo names stay as the
  // fallback for the offline/local session.
  const displayYou = home.data?.youName ?? you;
  const displayPartner = home.data?.partnerName ?? partner;
  const { data: distanceView } = useDistanceView();
  const { data: weather } = usePartnerWeather();
  const { data: ownWeather } = useMyWeather();
  const { data: batteryData } = useBatteryView();
  const batteryEnabled = useFeature('batteryTogether');
  // Tapping the weather card previews every sky condition in turn, then
  // returns to the live (or demo) sky. Previewing never changes real data.
  const { activeCondition, moonPhase, previewCondition } = useActiveSky();
  const cyclePreview = () => {
    const current = useCoupleStore.getState().skyPreviewIndex;
    useCoupleStore
      .getState()
      .setSkyPreviewIndex(
        current == null
          ? 0
          : current + 1 >= PREVIEW_CONDITIONS.length
          ? null
          : current + 1,
      );
  };
  const partnerOnline = distanceView?.isPartnerOnline ?? online;
  const distanceLabel = together
    ? t('today.togetherNow')
    : distanceView?.distanceKm != null
    ? `${formatKmLocalized(distanceView.distanceKm)} ${t(
        'settings.distanceUnit',
      )}`
    : distanceView?.partnerSharing
    ? t('today.locating')
    : distanceView
    ? t('today.partnerLocationOff')
    : t('today.kmApart', { value: formatNumber(distanceKm) });

  const partnerMoodState = home.data?.moods.partner ?? null;
  const partnerMoodText = partnerMoodState
    ? `${partnerMoodState.emoji} ${moodDisplayLabel(
        t,
        partnerMoodState.label,
      )}${partnerMoodState.note ? ` • ${partnerMoodState.note}` : ''}`
    : partnerMood;
  // Header shows the mood label first, with the emoji trailing on the right.
  const headerMoodText = partnerMoodState
    ? `${moodDisplayLabel(t, partnerMoodState.label)}${
        partnerMoodState.note ? ` • ${partnerMoodState.note}` : ''
      } ${partnerMoodState.emoji}`
    : partnerMood.replace(/^(\S+)\s+(.*)$/, '$2 $1');

  const cardHeight = responsive.isLandscape ? 120 : 168;

  // Page chrome follows the app theme (lavender background in light mode);
  // only the weather card interior paints the sky, with its own ink.
  const pageDark = theme.mode === 'dark';
  const glass = {
    backgroundColor: pageDark
      ? 'rgba(12,16,28,0.38)'
      : 'rgba(255,255,255,0.55)',
    borderColor: pageDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
  };
  const glassInk = pageDark ? '#FAF7F2' : '#2C2420';
  const glassMuted = pageDark ? 'rgba(250,247,242,0.76)' : '#5C534C';
  const tileGap = theme.spacing.sm;
  const tileWidth =
    (Math.min(responsive.width, responsive.contentMaxWidth) -
      responsive.horizontalPadding * 2 -
      tileGap * 3) /
    4;
  const illustrationSize = (aspect: number) => {
    const maxWidth = tileWidth * 0.82;
    const maxHeight = cardHeight * 0.48;
    let width = maxWidth;
    let height = width / aspect;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspect;
    }
    return { width, height };
  };
  const tileTints = pageDark
    ? { draw: '#4B2C20', snap: '#31254F', mood: '#4A3A18', mixtape: '#4A2338' }
    : { draw: '#FBD7BE', snap: '#DCC8F8', mood: '#FBE7A6', mixtape: '#F8C3DC' };
  const todayCardStyle = {
    flex: 1,
    height: cardHeight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.sm,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: glass.borderColor,
    backgroundColor: glass.backgroundColor,
  };
  const updatedAgo = distanceView?.lastUpdatedAt
    ? formatRelativeTime(distanceView.lastUpdatedAt)
    : '';
  const distanceCaption =
    distanceView?.partnerSharing && distanceView.lastUpdatedAt
      ? `${
          isStaleLocation(distanceView.lastUpdatedAt, Date.now())
            ? t('today.lastKnownFrom', { partner: displayPartner })
            : distanceView.partnerCity
            ? t('today.partnerInCity', {
                partner: displayPartner,
                city: distanceView.partnerCity,
              })
            : t('today.partnerLastLocation', { partner: displayPartner })
        }${
          updatedAgo
            ? ` · ${t('today.updatedSuffix', { time: updatedAgo })}`
            : ''
        }`
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <QaBackdrop />
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      >
        <View
          style={{
            gap: theme.spacing.sm,
            paddingHorizontal: responsive.horizontalPadding,
            paddingTop: theme.spacing.md,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: theme.spacing.sm,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.xs,
                flexShrink: 1,
              }}
            >
              <CouplePortrait
                you={displayYou}
                partner={displayPartner}
                yourPortrait={portraits[coupleName(you)]}
                partnerPortrait={portraits[coupleName(partner)]}
                yourImageUrl={home.data?.youAvatarUrl}
                partnerImageUrl={home.data?.partnerAvatarUrl}
                onEditOwn={() => navigation.navigate('Settings')}
                showEditBadge={false}
                size={40}
                ringColor="#FFF8F2"
              />
              <View
                accessibilityLabel={`${t('today.fromPartner', {
                  partner: displayPartner,
                })}: ${partnerMoodText}`}
                style={{ flexShrink: 1 }}
              >
                <AppText
                  variant="caption"
                  color={glassMuted}
                  numberOfLines={1}
                  style={{ fontSize: 10, lineHeight: 12 }}
                >
                  {t('today.fromPartner', { partner: displayPartner })}
                </AppText>
                <AppText numberOfLines={1} color={glassInk}>
                  {headerMoodText}
                </AppText>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: together }}
              onPress={() => setTogether(!together)}
              style={{
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: together
                  ? theme.colors.secondary
                  : glass.borderColor,
                backgroundColor: together
                  ? theme.colors.secondary
                  : glass.backgroundColor,
              }}
            >
              <AppText color={together ? theme.colors.onSecondary : glassInk}>
                {distanceLabel}
              </AppText>
            </Pressable>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
            }}
          >
            <View
              accessibilityLabel={
                partnerOnline
                  ? t('today.partnerOnlineLabel')
                  : t('today.partnerOfflineLabel')
              }
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: partnerOnline
                  ? theme.colors.success
                  : theme.colors.border,
              }}
            />
            <AppText
              variant="headline"
              color={theme.colors.text}
              style={{ flex: 1 }}
            >
              {`${displayYou} & ${displayPartner}`}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                widgetOpen
                  ? t('today.closeWidgetLabel')
                  : t('today.openWidgetLabel')
              }
              accessibilityState={{ expanded: widgetOpen }}
              onPress={() => setWidgetOpen(open => !open)}
              style={{
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
                backgroundColor: widgetOpen
                  ? theme.colors.primary
                  : theme.colors.surface,
                zIndex: 2,
              }}
            >
              <AppText
                variant="label"
                color={widgetOpen ? theme.colors.onPrimary : theme.colors.text}
              >
                {widgetOpen ? t('common.close') : t('today.widgetButton')}
              </AppText>
            </Pressable>
          </View>
          {distanceCaption ? (
            <AppText variant="caption" color={glassMuted}>
              {distanceCaption}
            </AppText>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              width: '100%',
              maxWidth: responsive.contentMaxWidth,
              alignSelf: 'center',
              paddingHorizontal: responsive.horizontalPadding,
              paddingVertical: theme.spacing.lg,
              // Clear the floating tab bar overlay (74dp pill + bottom margin).
              paddingBottom:
                insets.bottom + theme.spacing.sm + 74 + theme.spacing.lg,
              gap: theme.spacing.lg,
            }}
          >
            <WeatherInfoCard
              condition={sky}
              partner={displayPartner}
              onCycle={cyclePreview}
              city={distanceView?.partnerCity ?? null}
              weather={weather ?? null}
              ownWeather={ownWeather ?? null}
              ownCity={distanceView?.ownCity ?? null}
              fallbackSky={
                distanceView != null &&
                !distanceView.sharing &&
                !distanceView.partnerSharing &&
                previewCondition == null &&
                !weather?.available &&
                !ownWeather?.available
              }
              onConnectPress={() => navigation.navigate('Settings')}
              previewCondition={previewCondition}
              skyCondition={activeCondition}
              skyMoonPhase={moonPhase}
            />
            {batteryEnabled ? (
              <BatteryTogetherCard
                yours={batteryData?.yours ?? null}
                partner={batteryData?.partner ?? null}
                partnerName={displayPartner}
              />
            ) : null}
            <View style={{ position: 'relative' }}>
              {drawMenuOpen ? (
                <View
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: 0,
                    marginBottom: theme.spacing.xs,
                    zIndex: 5,
                    elevation: 5,
                    flexDirection: 'row',
                    gap: theme.spacing.md,
                    backgroundColor: theme.colors.surface,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.xl,
                    paddingVertical: theme.spacing.sm,
                    paddingHorizontal: theme.spacing.md,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('today.cardDraw')}
                    onPress={() => {
                      setDrawMenuOpen(false);
                      navigation.navigate('Draw');
                    }}
                    style={{
                      alignItems: 'center',
                      gap: theme.spacing.xs,
                    }}
                  >
                    <PlayTileIcon name="pencil" size={26} />
                    <AppText variant="caption" numberOfLines={1}>
                      {t('today.cardDraw')}
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('play.tiles.coDraw.title')}
                    onPress={() => {
                      setDrawMenuOpen(false);
                      navigation.navigate('CoDraw');
                    }}
                    style={{
                      alignItems: 'center',
                      gap: theme.spacing.xs,
                    }}
                  >
                    <PlayTileIcon name="telepathy" size={26} />
                    <AppText variant="caption" numberOfLines={1}>
                      {t('play.tiles.coDraw.title')}
                    </AppText>
                  </Pressable>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('today.cardDraw')} / ${t(
                    'play.tiles.coDraw.title',
                  )}`}
                  accessibilityState={{ expanded: drawMenuOpen }}
                  onPress={() => setDrawMenuOpen(open => !open)}
                  style={{ ...todayCardStyle, backgroundColor: tileTints.draw }}
                >
                  <Image
                    source={drawIllustration}
                    resizeMode="contain"
                    style={illustrationSize(1.059)}
                  />
                  <AppText variant="label" color={glassInk} numberOfLines={1}>
                    {t('today.cardDraw')}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={glassMuted}
                    align="center"
                    numberOfLines={2}
                  >
                    {t('today.cardDrawCaption')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('today.cardSnap')}
                  onPress={() => navigation.navigate('SnapCamera')}
                  style={{ ...todayCardStyle, backgroundColor: tileTints.snap }}
                >
                  <Image
                    source={snapIllustration}
                    resizeMode="contain"
                    style={illustrationSize(1.081)}
                  />
                  <AppText variant="label" color={glassInk} numberOfLines={1}>
                    {t('today.cardSnap')}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={glassMuted}
                    align="center"
                    numberOfLines={2}
                  >
                    {t('today.cardSnapCaption')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('today.cardSetMood')}
                  onPress={() => navigation.navigate('SetMood')}
                  style={{ ...todayCardStyle, backgroundColor: tileTints.mood }}
                >
                  <Image
                    source={moodIllustration}
                    resizeMode="contain"
                    style={illustrationSize(1.096)}
                  />
                  <AppText variant="label" color={glassInk} numberOfLines={1}>
                    {t('today.cardSetMood')}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={glassMuted}
                    align="center"
                    numberOfLines={2}
                  >
                    {t('today.cardSetMoodCaption')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('tabs.mixtape')}
                  onPress={() => navigation.navigate('Mixtape')}
                  style={{
                    ...todayCardStyle,
                    backgroundColor: tileTints.mixtape,
                  }}
                >
                  <Image
                    source={mixtapeIllustration}
                    resizeMode="contain"
                    style={illustrationSize(1.249)}
                  />
                  <AppText variant="label" color={glassInk} numberOfLines={1}>
                    {t('tabs.mixtape')}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={glassMuted}
                    align="center"
                    numberOfLines={2}
                  >
                    {t('today.cardMixtapeCaption')}
                  </AppText>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
        <WidgetBloomPopup
          visible={widgetOpen}
          onClose={() => setWidgetOpen(false)}
        >
          <WidgetPreviewCard
            strokes={showReceivedSnap ? [] : receivedDoodleStrokes ?? strokes}
            snap={null}
            photoUrl={showReceivedSnap ? snapPhotoUrl : null}
            moodLabel={partnerMoodText}
            popover
            height={responsive.isLandscape ? 84 : 96}
            caption={t('today.widgetCaption')}
          />
        </WidgetBloomPopup>
      </SafeAreaView>
    </View>
  );
}
