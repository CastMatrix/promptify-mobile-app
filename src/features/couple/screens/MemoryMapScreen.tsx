import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import type { MemoryPin, MemoryPinKind } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const KIND_FILTERS: { id: 'all' | MemoryPinKind; labelKey: string }[] = [
  { id: 'all', labelKey: 'memoryMap.filters.all' },
  { id: 'meetup', labelKey: 'memoryMap.filters.meetup' },
  { id: 'snap', labelKey: 'memoryMap.filters.snap' },
];

const ALL_CITIES = '__all__';

const PIN_LAYOUT: Record<string, { top: `${number}%`; left: `${number}%` }> = {
  'pin-blr': { top: '58%', left: '28%' },
  'pin-del': { top: '22%', left: '42%' },
  'pin-goa': { top: '72%', left: '18%' },
  'pin-hyd': { top: '48%', left: '46%' },
};

export function MemoryMapScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const pins = useCoupleStore(state => state.memoryPins);
  const [kind, setKind] = useState<'all' | MemoryPinKind>('all');
  const [city, setCity] = useState(ALL_CITIES);
  const [selectedId, setSelectedId] = useState(pins[0]?.id ?? '');
  const cities = [ALL_CITIES, ...new Set(pins.map(pin => pin.cityLabel))];
  const visible = pins.filter(pin => {
    const kindOk = kind === 'all' || pin.kind === kind;
    const cityOk = city === ALL_CITIES || pin.cityLabel === city;
    return kindOk && cityOk;
  });
  const selected =
    visible.find(pin => pin.id === selectedId) ?? visible[0] ?? null;

  const mapWash = theme.mode === 'dark' ? '#3A3020' : '#FFF6DE';

  return (
    <PlayFrame
      kicker={t('play.segments.gifts')}
      title={t('play.tiles.memoryMap.title')}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {KIND_FILTERS.map(option => (
          <AppButton
            key={option.id}
            label={t(option.labelKey)}
            variant={kind === option.id ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setKind(option.id)}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {cities.map(label => (
          <AppButton
            key={label}
            label={label === ALL_CITIES ? t('memoryMap.allCities') : label}
            variant={city === label ? 'secondary' : 'outline'}
            fullWidth={false}
            onPress={() => setCity(label)}
          />
        ))}
      </View>
      <View
        style={{
          height: 280,
          borderRadius: theme.radius.xl,
          backgroundColor: mapWash,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: '38%',
            left: '8%',
            right: '8%',
            height: 2,
            backgroundColor: theme.colors.border,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: '46%',
            top: '10%',
            bottom: '10%',
            width: 2,
            backgroundColor: theme.colors.border,
          }}
        />
        {visible.map(pin => (
          <PinDot
            key={pin.id}
            pin={pin}
            selected={selected?.id === pin.id}
            onPress={() => setSelectedId(pin.id)}
          />
        ))}
      </View>
      {selected ? (
        <View
          style={{
            gap: theme.spacing.xs,
            padding: theme.spacing.lg,
            borderRadius: theme.radius.xl,
            backgroundColor: theme.mode === 'dark' ? '#3A2A24' : '#FFF4EA',
            ...theme.shadows.sm,
          }}
        >
          <AppText variant="label">
            {selected.kind === 'meetup'
              ? t('memoryMap.kindMeetup')
              : t('memoryMap.kindSnap')}
          </AppText>
          <AppText variant="title">
            {`${selected.placeName}, ${selected.cityLabel}`}
          </AppText>
          <AppText color={theme.colors.textSecondary}>
            {selected.coordsLabel}
          </AppText>
          <AppText>{selected.dateLabel}</AppText>
          <AppText>{selected.caption}</AppText>
        </View>
      ) : (
        <AppText color={theme.colors.textSecondary}>
          {t('memoryMap.noPins')}
        </AppText>
      )}
    </PlayFrame>
  );
}

function PinDot({
  pin,
  selected,
  onPress,
}: {
  pin: MemoryPin;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const spot = PIN_LAYOUT[pin.id] ?? { top: '50%', left: '50%' };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pin.placeName}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        position: 'absolute',
        top: spot.top,
        left: spot.left,
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: selected ? 18 : 14,
          height: selected ? 18 : 14,
          borderRadius: 9,
          backgroundColor:
            pin.kind === 'meetup'
              ? theme.colors.primary
              : theme.colors.lavender,
          borderWidth: 2,
          borderColor: theme.colors.surface,
        }}
      />
      <AppText variant="caption">{pin.cityLabel}</AppText>
    </Pressable>
  );
}
