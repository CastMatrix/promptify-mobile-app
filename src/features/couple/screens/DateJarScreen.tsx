import { useMemo, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

import {
  AppButton,
  AppInput,
  AppModal,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { SoftCard } from '../components/SoftCard';
import type { DateJarCategory, DateJarItem } from '../model/types';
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
  const [winner, setWinner] = useState<DateJarItem | null>(null);
  const [spinning, setSpinning] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;

  const visible = useMemo(
    () =>
      items.filter(item =>
        filter === 'all' ? true : item.category === filter,
      ),
    [filter, items],
  );
  const pool = visible.filter(item => !item.completed);

  const spinWheel = () => {
    const choices = pool.length > 0 ? pool : visible;
    const picked = choices[Math.floor(Math.random() * choices.length)];
    if (!picked) {
      return;
    }
    setSpinning(true);
    setWinner(null);
    spin.setValue(0);
    Animated.timing(spin, {
      toValue: 1,
      duration: 1600,
      useNativeDriver: true,
    }).start(() => {
      setSpinning(false);
      setWinner(picked);
    });
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Date jar</AppText>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <AppButton
            label="Watch party"
            variant="secondary"
            fullWidth={false}
            onPress={() => {
              const parent =
                navigation.getParent<
                  NativeStackNavigationProp<CoupleStackParamList>
                >();
              (parent ?? navigation).navigate('WatchParty');
            }}
          />
          <AppButton
            label="Close"
            variant="ghost"
            fullWidth={false}
            onPress={() => navigation.goBack()}
          />
        </View>
      </View>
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
                  : theme.colors.surface,
              }}
            >
              <AppText color={selected ? '#2C2420' : theme.colors.text}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <Animated.View
        style={{
          alignSelf: 'center',
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: theme.colors.secondary,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [
            {
              rotate: spin.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '1080deg'],
              }),
            },
          ],
        }}
      >
        <AppText variant="title" align="center">
          Spin
        </AppText>
      </Animated.View>
      <AppButton
        label={spinning ? 'Spinning…' : 'Spin the Wheel'}
        disabled={spinning || visible.length === 0}
        onPress={spinWheel}
      />
      {winner ? (
        <SoftCard>
          <AppText variant="label">Tonight's pick 🎉</AppText>
          <AppText variant="title">{winner.title}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {`${winner.category} · added by ${winner.addedBy}`}
          </AppText>
          <AppButton
            label="Mark as Tonight's Date"
            onPress={() => {
              if (!winner.completed) {
                toggleDateIdea(winner.id);
              }
            }}
          />
        </SoftCard>
      ) : null}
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
            backgroundColor: theme.colors.surface,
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
    </Screen>
  );
}
