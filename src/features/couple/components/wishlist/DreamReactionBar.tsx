import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import {
  WISH_REACTIONS,
  type WishReaction,
  type WishReactionView,
} from '../../model/wishlist';
import { REACTION_GLYPH } from './wishlistUi';

export function DreamReactionBar({
  reactions,
  selected,
  onSelect,
}: {
  reactions: WishReactionView[];
  selected: WishReaction | null;
  onSelect: (reaction: WishReaction) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText variant="label">{t('wishlist.reactionPrompt')}</AppText>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          padding: 6,
          borderRadius: 32,
          backgroundColor:
            theme.mode === 'dark'
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(255,255,255,0.55)',
        }}
      >
        {WISH_REACTIONS.map(reaction => {
          const active = selected === reaction;
          const partnered = reactions.some(
            item => item.reaction === reaction && item.partner,
          );
          return (
            <Pressable
              key={reaction}
              accessibilityRole="button"
              accessibilityLabel={t(`wishlist.reactions.${reaction}`)}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(reaction)}
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active
                  ? theme.mode === 'dark'
                    ? '#3A2A55'
                    : '#FFFFFF'
                  : 'transparent',
                borderWidth: active ? 2 : 0,
                borderColor: theme.colors.primary,
              }}
            >
              <AppText style={{ fontSize: 22, lineHeight: 26 }}>
                {REACTION_GLYPH[reaction]}
              </AppText>
              {partnered ? (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 4,
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: theme.colors.primary,
                  }}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
