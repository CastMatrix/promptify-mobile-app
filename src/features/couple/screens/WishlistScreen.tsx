import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import {
  AppButton,
  AppInput,
  AppModal,
  AppSwitch,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { GiftOccasion } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const OCCASIONS: GiftOccasion[] = ['Birthday', 'Anniversary', 'Just Because'];

export function WishlistScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const partner = useCoupleStore(state => state.partner);
  const items = useCoupleStore(state => state.wishlistItems);
  const addWishlistItem = useCoupleStore(state => state.addWishlistItem);
  const claimWishlistItem = useCoupleStore(state => state.claimWishlistItem);
  const setSpoilerShield = useCoupleStore(state => state.setSpoilerShield);
  const [mine, setMine] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [size, setSize] = useState('');
  const [occasion, setOccasion] = useState<GiftOccasion>('Birthday');
  const shieldOn = items.some(
    item => item.addedBy === 'Diya' && item.spoilerShield,
  );
  const visible = items.filter(item =>
    mine ? item.addedBy === 'Diya' : item.addedBy === 'You',
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Wishlists</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <AppSwitch
        label="Spoiler Shield"
        value={shieldOn}
        onValueChange={setSpoilerShield}
      />
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {`Shield hides hints ${partner} left for you, so a birthday gift stays a surprise.`}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label="Ideas to Gift"
          variant={mine ? 'outline' : 'primary'}
          fullWidth={false}
          onPress={() => setMine(false)}
        />
        <AppButton
          label="My Hints"
          variant={mine ? 'primary' : 'outline'}
          fullWidth={false}
          onPress={() => setMine(true)}
        />
      </View>
      {visible.map(item => {
        const hidden = mine && item.spoilerShield;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => {
              if (!hidden) {
                claimWishlistItem(item.id);
              }
            }}
            style={{
              gap: theme.spacing.xs,
              padding: theme.spacing.lg,
              borderRadius: theme.radius.xl,
              backgroundColor: theme.colors.surface,
            }}
          >
            <AppText variant="title">
              {hidden ? 'Hidden surprise' : item.title}
            </AppText>
            {hidden ? null : (
              <AppText color={theme.colors.textSecondary}>
                {item.urlOrNote}
              </AppText>
            )}
            {item.sizeOrVariant && !hidden ? (
              <AppText variant="caption">{item.sizeOrVariant}</AppText>
            ) : null}
            <AppText variant="label">{item.occasion}</AppText>
            {item.isClaimed ? (
              <AppText variant="label" color={theme.colors.lavender}>
                Claimed (Secret)
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
      <AppButton label="Add a hint" onPress={() => setAdding(true)} />
      <AppModal
        visible={adding}
        title="Add a hint"
        onClose={() => setAdding(false)}
      >
        <AppInput label="Title" value={title} onChangeText={setTitle} />
        <AppInput
          label="Link or store hint"
          value={note}
          onChangeText={setNote}
        />
        <AppInput
          label="Size or variant"
          value={size}
          onChangeText={setSize}
          placeholder="Size M"
        />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {OCCASIONS.map(option => (
            <AppButton
              key={option}
              label={option}
              variant={occasion === option ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setOccasion(option)}
            />
          ))}
        </View>
        <AppButton
          label="Save"
          onPress={() => {
            if (title.trim().length === 0) {
              return;
            }
            addWishlistItem({
              title: title.trim(),
              urlOrNote: note.trim() || 'No note',
              sizeOrVariant: size.trim() || undefined,
              occasion,
            });
            setTitle('');
            setNote('');
            setSize('');
            setAdding(false);
          }}
        />
      </AppModal>
    </Screen>
  );
}
