import { Pressable, View } from 'react-native';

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
  skyConditionById,
} from '../../model/skyCondition';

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
  const label = info ? info.label : legacySky.label;
  const subline =
    liveInfo && weather?.feelsLikeC != null
      ? `Feels like ${Math.round(weather.feelsLikeC)}° · Where ${partner} is`
      : `Where ${partner} is`;

  const moonLine = (() => {
    if (!info || !isNightCondition(info.id)) {
      return null;
    }
    if (previewInfo) {
      const phase = previewInfo.demo.moonPhase;
      if (phase == null) {
        return null;
      }
      return `Moon · ${moonLabelForPhase(phase)} · ${Math.round(
        moonIlluminationForPhase(phase) * 100,
      )}% lit`;
    }
    if (weather?.moonLabel) {
      const pct =
        weather.moonIllumination != null
          ? ` · ${Math.round(weather.moonIllumination * 100)}% lit`
          : '';
      return `Moon · ${weather.moonLabel}${pct}`;
    }
    return null;
  })();

  const accessibilityLabel = previewInfo
    ? `Previewing ${info?.label} at ${partner}'s place in ${locationLabel}. Show the next sky.`
    : liveInfo
    ? `${partner}'s weather in ${locationLabel} is ${label}, ${temperature} degrees. Show the next sky.`
    : `${partner}'s weather in ${locationLabel}, ${legacySky.label}. Show the next sky there.`;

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
          {`${partner}'s weather · ${locationLabel}`}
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
              Preview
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
          {`${temperature}°`}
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
