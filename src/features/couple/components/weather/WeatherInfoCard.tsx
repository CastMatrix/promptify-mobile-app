import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type {
  PartnerWeather,
  SkyConditionId,
} from '../../../location/model/types';
import {
  skyById,
  skyReading,
  skyScene,
  type GoogleWeatherId,
} from '../../model/googleWeather';
import {
  isNightCondition,
  moonIlluminationForPhase,
  moonLabelForPhase,
  moonPhaseKey,
  skyConditionById,
} from '../../model/skyCondition';
import { formatNumber } from '../../../../localization/formatting';
import { SkyBackdrop } from './SkyBackdrop';
import { WeatherEffects } from './WeatherEffects';
import { WEATHER_CAT_OVERHANG, WeatherSleepCat } from './WeatherSleepCat';
import { PlayTileIcon } from '../PlayTileIcon';

const PARTNER_SKY_FALLBACK = require('../../../../assets/images/partner-sky-fallback.jpg');

interface WeatherInfoCardProps {
  condition: GoogleWeatherId;
  partner: string;
  onCycle: () => void;
  /** Sky painted inside the card (preview-aware, from TodayScreen). */
  skyCondition: SkyConditionId;
  skyMoonPhase: number | null;
  /** Real city from the partner's shared location; falls back to the demo sky city. */
  city?: string | null;
  /** Live partner weather; takes over the card when available. */
  weather?: PartnerWeather | null;
  /** Caller's own live weather; shown when the partner is not sharing. */
  ownWeather?: PartnerWeather | null;
  /** Real city of the caller's shared location. */
  ownCity?: string | null;
  /** True when neither member is sharing location: the card shows the
      fallback sky image with the connect prompt instead. */
  fallbackSky?: boolean;
  /** Opens Settings, where location sharing can be turned on. */
  onConnectPress?: () => void;
  /** When set, the card previews this condition with demo facts. */
  previewCondition?: SkyConditionId | null;
}

export function WeatherInfoCard({
  condition,
  partner,
  onCycle,
  skyCondition,
  skyMoonPhase,
  city,
  weather,
  ownWeather,
  ownCity,
  fallbackSky,
  onConnectPress,
  previewCondition,
}: WeatherInfoCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const legacySky = skyById(condition);
  const legacyScene = skyScene(condition);
  const reading = skyReading(condition, partner);

  const previewInfo = previewCondition
    ? skyConditionById(previewCondition)
    : null;
  const liveInfo =
    !previewInfo && weather?.available && weather.condition
      ? skyConditionById(weather.condition)
      : null;
  const ownInfo =
    !previewInfo && !liveInfo && ownWeather?.available && ownWeather.condition
      ? skyConditionById(ownWeather.condition)
      : null;
  const info = previewInfo ?? liveInfo ?? ownInfo;
  /** Neither member is sharing: the photo fallback takes over the card. */
  const showFallback = fallbackSky === true && !previewInfo;
  const liveReading = liveInfo ? weather : ownInfo ? ownWeather : null;

  const scene = info ? info.scene : legacyScene;
  const light = scene.ink === 'light';
  const ink = light ? '#FAF7F2' : '#2C2420';
  const muted = light ? 'rgba(250,247,242,0.76)' : '#5C534C';
  const locationLabel = city ?? reading.location;

  const temperature = previewInfo
    ? previewInfo.demo.celsius
    : liveInfo && weather?.temperatureC != null
    ? Math.round(weather.temperatureC)
    : ownInfo && ownWeather?.temperatureC != null
    ? Math.round(ownWeather.temperatureC)
    : reading.celsius;
  const emoji = info ? info.emoji : legacySky.emoji;
  const label = info
    ? t(`weather.conditions.${info.id}`, { defaultValue: info.label })
    : t(`weather.legacy.${legacySky.id}`, {
        defaultValue: legacySky.label,
      });
  const whereLine = ownInfo
    ? t('weather.whereYou')
    : t('weather.wherePartner', { partner });
  const subline =
    liveReading && liveReading.feelsLikeC != null
      ? `${t('weather.feelsLike', {
          value: formatNumber(Math.round(liveReading.feelsLikeC)),
        })} · ${whereLine}`
      : whereLine;
  const titleText = ownInfo
    ? ownCity
      ? t('weather.yourWeatherTitle', { city: ownCity })
      : t('weather.yourWeather')
    : t('weather.partnerWeatherTitle', { partner, city: locationLabel });

  const moonLine = (() => {
    if (!info || !isNightCondition(info.id)) {
      return null;
    }
    if (previewInfo) {
      const phase = previewInfo.demo.moonPhase;
      if (phase == null) {
        return null;
      }
      return t('weather.moonLine', {
        phase: t(`weather.moon.${moonPhaseKey(phase)}`, {
          defaultValue: moonLabelForPhase(phase),
        }),
        percent: formatNumber(
          Math.round(moonIlluminationForPhase(phase) * 100),
        ),
      });
    }
    if (liveReading?.moonLabel) {
      return liveReading.moonIllumination != null
        ? t('weather.moonLine', {
            phase: liveReading.moonLabel,
            percent: formatNumber(
              Math.round(liveReading.moonIllumination * 100),
            ),
          })
        : t('weather.moonNamed', { phase: liveReading.moonLabel });
    }
    return null;
  })();

  const accessibilityLabel = previewInfo
    ? t('weather.previewingA11y', {
        condition: label,
        partner,
        city: locationLabel,
      })
    : liveInfo
    ? t('weather.liveA11y', {
        partner,
        city: locationLabel,
        condition: label,
        temperature: formatNumber(temperature),
      })
    : ownInfo
    ? t('weather.ownLiveA11y', {
        condition: label,
        temperature: formatNumber(temperature),
      })
    : t('weather.legacyA11y', {
        partner,
        city: locationLabel,
        condition: label,
      });

  if (showFallback) {
    return (
      <View style={{ paddingTop: WEATHER_CAT_OVERHANG, marginTop: -20 }}>
        <View
          style={{
            borderRadius: theme.radius.xl,
            overflow: 'hidden',
            backgroundColor: '#0D1330',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.18)',
          }}
        >
          <Image
            source={PARTNER_SKY_FALLBACK}
            style={{ width: '100%', height: 152 }}
            resizeMode="cover"
            accessibilityLabel={t('weather.connectPartnerSky')}
          />
          <Pressable
            accessibilityRole={onConnectPress ? 'button' : undefined}
            accessibilityLabel={t('weather.connectPartnerSkyA11y')}
            onPress={onConnectPress}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
            }}
          >
            <PlayTileIcon name="pin" size={22} color="#C4B5FD" />
            <AppText variant="label" color="#FAF7F2" style={{ flexShrink: 1 }}>
              {t('weather.connectPartnerSky')}
            </AppText>
          </Pressable>
        </View>
        <WeatherSleepCat />
      </View>
    );
  }

  return (
    <View style={{ paddingTop: WEATHER_CAT_OVERHANG, marginTop: -12 }}>
      <View
        style={{
          borderRadius: theme.radius.xl,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
          overflow: 'hidden',
          backgroundColor: light
            ? 'rgba(12,16,28,0.38)'
            : 'rgba(255,255,255,0.62)',
          borderWidth: 1,
          borderColor: light
            ? 'rgba(255,255,255,0.18)'
            : 'rgba(255,255,255,0.7)',
        }}
      >
        <SkyBackdrop
          compact
          condition={skyCondition}
          moonPhase={skyMoonPhase}
        />
        <WeatherEffects compact condition={skyCondition} />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          <AppText
            variant="label"
            color={muted}
            style={{ flex: 1, flexShrink: 1 }}
          >
            {titleText}
          </AppText>
          {previewInfo ? (
            <View
              style={{
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: 2,
                borderRadius: theme.radius.pill,
                backgroundColor: light
                  ? 'rgba(255,255,255,0.22)'
                  : 'rgba(44,36,32,0.12)',
              }}
            >
              <AppText variant="label" color={ink}>
                {t('weather.preview')}
              </AppText>
            </View>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onCycle}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.md,
          }}
        >
          <AppText variant="display" color={ink}>
            {`${formatNumber(temperature)}°`}
          </AppText>
          <View style={{ flex: 1, gap: theme.spacing.xs }}>
            <AppText variant="title" color={ink}>
              {`${emoji}  ${label}`}
            </AppText>
            <AppText variant="caption" color={muted}>
              {subline}
            </AppText>
          </View>
        </Pressable>
        {moonLine ? (
          <AppText variant="caption" color={muted}>
            {moonLine}
          </AppText>
        ) : null}
      </View>
      <WeatherSleepCat />
    </View>
  );
}
