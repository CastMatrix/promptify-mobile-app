import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppInput,
  AppModal,
  AppSwitch,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import type { GiftOccasion } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const OCCASIONS: GiftOccasion[] = ['Birthday', 'Anniversary', 'Just Because'];

const OCCASION_KEYS: Record<GiftOccasion, string> = {
  Birthday: 'wishlist.occasions.birthday',
  Anniversary: 'wishlist.occasions.anniversary',
  'Just Because': 'wishlist.occasions.justBecause',
};

export function WishlistScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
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

  const giftWash = theme.mode === 'dark' ? '#3A2A24' : '#FFF4EA';

  return (
    <PlayFrame
      kicker={t('play.segments.gifts')}
      title={t('play.tiles.wishlists.title')}
    >
      <AppSwitch
        label={t('wishlist.shieldLabel')}
        value={shieldOn}
        onValueChange={setSpoilerShield}
      />
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('wishlist.shieldCaption', { partner })}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label={t('wishlist.ideasToGift')}
          variant={mine ? 'outline' : 'primary'}
          fullWidth={false}
          onPress={() => setMine(false)}
        />
        <AppButton
          label={t('wishlist.myHints')}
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
              backgroundColor: hidden
                ? theme.mode === 'dark'
                  ? '#2A2440'
                  : '#F6F1FF'
                : giftWash,
            }}
          >
            <AppText variant="title">
              {hidden ? t('wishlist.hiddenSurprise') : item.title}
            </AppText>
            {hidden ? null : (
              <AppText color={theme.colors.textSecondary}>
                {item.urlOrNote}
              </AppText>
            )}
            {item.sizeOrVariant && !hidden ? (
              <AppText variant="caption">{item.sizeOrVariant}</AppText>
            ) : null}
            <AppText variant="label">
              {t(OCCASION_KEYS[item.occasion], { defaultValue: item.occasion })}
            </AppText>
            {item.isClaimed ? (
              <AppText variant="label" color={theme.colors.lavender}>
                {t('wishlist.claimedSecret')}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
      <AppButton
        label={t('wishlist.addHint')}
        onPress={() => setAdding(true)}
      />
      <AppModal
        visible={adding}
        title={t('wishlist.addHint')}
        onClose={() => setAdding(false)}
      >
        <AppInput
          label={t('common.title')}
          value={title}
          onChangeText={setTitle}
        />
        <AppInput
          label={t('wishlist.linkHintField')}
          value={note}
          onChangeText={setNote}
        />
        <AppInput
          label={t('wishlist.sizeField')}
          value={size}
          onChangeText={setSize}
          placeholder={t('wishlist.sizePlaceholder')}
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
              label={t(OCCASION_KEYS[option], { defaultValue: option })}
              variant={occasion === option ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setOccasion(option)}
            />
          ))}
        </View>
        <AppButton
          label={t('common.save')}
          onPress={() => {
            if (title.trim().length === 0) {
              return;
            }
            addWishlistItem({
              title: title.trim(),
              urlOrNote: note.trim() || t('wishlist.noNote'),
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
    </PlayFrame>
  );
}
