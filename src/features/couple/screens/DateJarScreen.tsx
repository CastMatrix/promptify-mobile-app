import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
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

const FILTERS: { id: 'all' | DateJarCategory; labelKey: string }[] = [
  { id: 'all', labelKey: 'dateJar.filters.all' },
  { id: 'movie', labelKey: 'dateJar.filters.movie' },
  { id: 'restaurant', labelKey: 'dateJar.filters.restaurant' },
  { id: 'trip', labelKey: 'dateJar.filters.trip' },
];

export function DateJarScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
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
    <PlayFrame
      kicker={t('play.segments.dates')}
      title={t('play.tiles.dateJar.title')}
    >
      <AppButton
        label={t('play.tiles.watchParty.title')}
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
                {t(option.labelKey)}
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
            {t('dateJar.itemMeta', {
              category: t(`dateJar.filters.${item.category}`, {
                defaultValue: item.category,
              }),
              by: item.addedBy,
            })}
          </AppText>
        </Pressable>
      ))}
      <AppButton
        label={t('dateJar.addIdea')}
        variant="outline"
        onPress={() => setAdding(true)}
      />
      <AppModal
        visible={adding}
        title={t('dateJar.newIdea')}
        onClose={() => setAdding(false)}
      >
        <AppInput
          label={t('common.title')}
          value={title}
          onChangeText={setTitle}
        />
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
              label={t(option.labelKey)}
              variant={category === option.id ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setCategory(option.id as DateJarCategory)}
            />
          ))}
        </View>
        <AppButton
          label={t('common.save')}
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
