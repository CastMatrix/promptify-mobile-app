import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { MemoryPin, MemoryPinKind } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const KIND_FILTERS: { id: 'all' | MemoryPinKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'meetup', label: 'Meetups' },
  { id: 'snap', label: 'Snaps' },
];

const PIN_LAYOUT: Record<string, { top: `${number}%`; left: `${number}%` }> = {
  'pin-blr': { top: '58%', left: '28%' },
  'pin-del': { top: '22%', left: '42%' },
  'pin-goa': { top: '72%', left: '18%' },
  'pin-hyd': { top: '48%', left: '46%' },
};

export function MemoryMapScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const pins = useCoupleStore(state => state.memoryPins);
  const [kind, setKind] = useState<'all' | MemoryPinKind>('all');
  const [city, setCity] = useState('All cities');
  const [selectedId, setSelectedId] = useState(pins[0]?.id ?? '');
  const cities = ['All cities', ...new Set(pins.map(pin => pin.cityLabel))];
  const visible = pins.filter(pin => {
    const kindOk = kind === 'all' || pin.kind === kind;
    const cityOk = city === 'All cities' || pin.cityLabel === city;
    return kindOk && cityOk;
  });
  const selected =
    visible.find(pin => pin.id === selectedId) ?? visible[0] ?? null;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Memory map</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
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
            label={option.label}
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
            label={label}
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
          backgroundColor: theme.colors.surface,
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
            backgroundColor: theme.colors.surface,
            ...theme.shadows.sm,
          }}
        >
          <AppText variant="label">
            {selected.kind === 'meetup' ? 'Meetup' : 'Snap'}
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
          No pins in this filter.
        </AppText>
      )}
    </Screen>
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
