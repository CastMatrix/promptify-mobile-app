import { Pressable, View } from 'react-native';
// import { ScrollView } from 'react-native';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import {
  skyById,
  skyReading,
  skyScene,
  type GoogleWeatherId,
} from '../../model/googleWeather';

interface WeatherInfoCardProps {
  condition: GoogleWeatherId;
  partner: string;
  onCycle: () => void;
  /** Real city from the partner's shared location; falls back to the demo sky city. */
  city?: string | null;
}

export function WeatherInfoCard({
  condition,
  partner,
  onCycle,
  city,
}: WeatherInfoCardProps) {
  const theme = useTheme();
  const sky = skyById(condition);
  const scene = skyScene(condition);
  const reading = skyReading(condition, partner);
  const locationLabel = city ?? reading.location;
  const light = scene.ink === 'light';
  const ink = light ? '#FAF7F2' : '#2C2420';
  const muted = light ? 'rgba(250,247,242,0.76)' : '#5C534C';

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
      <AppText variant="label" color={muted}>
        {`${partner}'s weather · ${locationLabel}`}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${partner}'s weather in ${locationLabel}, ${sky.label}. Show the next sky there.`}
        onPress={onCycle}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
        }}
      >
        <AppText variant="display" color={ink}>
          {`${reading.celsius}°`}
        </AppText>
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <AppText variant="title" color={ink}>
            {`${sky.emoji}  ${sky.label}`}
          </AppText>
          <AppText variant="caption" color={muted}>
            {`Where ${partner} is`}
          </AppText>
        </View>
      </Pressable>
      {/*
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.spacing.sm }}
      >
        {reading.hourly.map(slot => (
          <View
            key={slot.hour}
            style={{
              minWidth: 68,
              alignItems: 'center',
              gap: 2,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.sm,
              borderRadius: theme.radius.lg,
              backgroundColor: light
                ? 'rgba(255,255,255,0.12)'
                : 'rgba(255,255,255,0.55)',
            }}
          >
            <AppText variant="caption" color={muted}>
              {slot.hour}
            </AppText>
            <AppText>{sky.emoji}</AppText>
            <AppText variant="label" color={ink}>
              {`${slot.celsius}°`}
            </AppText>
          </View>
        ))}
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          rowGap: theme.spacing.sm,
        }}
      >
        <Fact
          label="Humidity"
          value={`${reading.humidity}%`}
          ink={ink}
          muted={muted}
        />
        <Fact
          label="Wind"
          value={`${reading.windKph} km/h`}
          ink={ink}
          muted={muted}
        />
        <Fact label="Sunrise" value={reading.sunrise} ink={ink} muted={muted} />
        <Fact label="Sunset" value={reading.sunset} ink={ink} muted={muted} />
      </View>
      */}
    </View>
  );
}

// function Fact({
//   label,
//   value,
//   ink,
//   muted,
// }: {
//   label: string;
//   value: string;
//   ink: string;
//   muted: string;
// }) {
//   return (
//     <View style={{ width: '50%', gap: 2 }}>
//       <AppText variant="caption" color={muted}>
//         {label}
//       </AppText>
//       <AppText variant="label" color={ink}>
//         {value}
//       </AppText>
//     </View>
//   );
// }
