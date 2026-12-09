import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

import {
  AppButton,
  AppInput,
  AppModal,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import type { DateJarCategory } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const FILTERS: { id: 'all' | DateJarCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'movie', label: 'Movies' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'trip', label: 'Trips' },
];

export function DateJarScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const items = useCoupleStore(state => state.dateJarItems);
  const addDateIdea = useCoupleStore(state => state.addDateIdea);
  const toggleDateIdea = useCoupleStore(state => state.toggleDateIdea);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DateJarCategory>('movie');

  const visible = useMemo(
    () =>
      items.filter(item =>
        filter === 'all' ? true : item.category === filter,
      ),
    [filter, items],
  );

  const jarWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';

  return (
    <PlayFrame kicker="Dates" title="Date jar">
      <AppButton
        label="Watch party"
        variant="secondary"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('WatchParty');
        }}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {FILTERS.map(option => {
          const selected = option.id === filter;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(option.id)}
              style={{
                minHeight: 44,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.pill,
                backgroundColor: selected
                  ? theme.colors.lavender
                  : 'rgba(255,255,255,0.55)',
                borderWidth: 1,
                borderColor: selected
                  ? theme.colors.lavender
                  : 'rgba(255,255,255,0.7)',
              }}
            >
              <AppText color={selected ? '#2C2420' : theme.colors.text}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {visible.map(item => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityState={{ checked: item.completed }}
          onPress={() => toggleDateIdea(item.id)}
          style={{
            minHeight: 56,
            justifyContent: 'center',
            padding: theme.spacing.md,
            borderRadius: theme.radius.lg,
            backgroundColor: item.completed
              ? 'rgba(255,255,255,0.35)'
              : jarWash,
          }}
        >
          <AppText
            color={
              item.completed ? theme.colors.textSecondary : theme.colors.text
            }
          >
            {`${item.completed ? '✓ ' : ''}${item.title}`}
          </AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {`${item.category} · ${item.addedBy}`}
          </AppText>
        </Pressable>
      ))}
      <AppButton
        label="Add an idea"
        variant="outline"
        onPress={() => setAdding(true)}
      />
      <AppModal
        visible={adding}
        title="New date idea"
        onClose={() => setAdding(false)}
      >
        <AppInput label="Title" value={title} onChangeText={setTitle} />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {FILTERS.filter(option => option.id !== 'all').map(option => (
            <AppButton
              key={option.id}
              label={option.label}
              variant={category === option.id ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setCategory(option.id as DateJarCategory)}
            />
          ))}
        </View>
        <AppButton
          label="Save"
          onPress={() => {
            if (title.trim().length === 0) {
              return;
            }
            addDateIdea(title, category);
            setTitle('');
            setAdding(false);
          }}
        />
      </AppModal>
    </PlayFrame>
  );
}
