import { Pressable, View } from 'react-native';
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

interface WeatherInfoCardProps {
  condition: GoogleWeatherId;
  partner: string;
  onCycle: () => void;
  /** Real city from the partner's shared location; falls back to the demo sky city. */
  city?: string | null;
  /** Live partner weather; takes over the card when available. */
  weather?: PartnerWeather | null;
  /** When set, the card previews this condition with demo facts. */
  previewCondition?: SkyConditionId | null;
}

export function WeatherInfoCard({
  condition,
  partner,
  onCycle,
  city,
  weather,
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
  const info = previewInfo ?? liveInfo;

  const scene = info ? info.scene : legacyScene;
  const light = scene.ink === 'light';
  const ink = light ? '#FAF7F2' : '#2C2420';
  const muted = light ? 'rgba(250,247,242,0.76)' : '#5C534C';
  const locationLabel = city ?? reading.location;

  const temperature = previewInfo
    ? previewInfo.demo.celsius
    : liveInfo && weather?.temperatureC != null
    ? Math.round(weather.temperatureC)
    : reading.celsius;
  const emoji = info ? info.emoji : legacySky.emoji;
  const label = info
    ? t(`weather.conditions.${info.id}`, { defaultValue: info.label })
    : t(`weather.legacy.${legacySky.id}`, {
        defaultValue: legacySky.label,
      });
  const subline =
    liveInfo && weather?.feelsLikeC != null
      ? `${t('weather.feelsLike', {
          value: formatNumber(Math.round(weather.feelsLikeC)),
        })} · ${t('weather.wherePartner', { partner })}`
      : t('weather.wherePartner', { partner });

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
    if (weather?.moonLabel) {
      return weather.moonIllumination != null
        ? t('weather.moonLine', {
            phase: weather.moonLabel,
            percent: formatNumber(Math.round(weather.moonIllumination * 100)),
          })
        : t('weather.moonNamed', { phase: weather.moonLabel });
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
    : t('weather.legacyA11y', {
        partner,
        city: locationLabel,
        condition: label,
      });

  return (
    <View
      style={{
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
        backgroundColor: light
          ? 'rgba(12,16,28,0.38)'
          : 'rgba(255,255,255,0.62)',
        borderWidth: 1,
        borderColor: light ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
      }}
    >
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
          {t('weather.partnerWeatherTitle', { partner, city: locationLabel })}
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
  );
}
