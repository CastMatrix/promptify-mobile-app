import { useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';

const REACTIONS = ['❤️', '😂', '🔥'];

export function ReactionBar({ onReact }: { onReact: (emoji: string) => void }) {
  const theme = useTheme();
  return (
    <View
      style={{
        position: 'absolute',
        right: theme.spacing.md,
        bottom: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      {REACTIONS.map(emoji => (
        <ReactionButton
          key={emoji}
          emoji={emoji}
          onPress={() => onReact(emoji)}
        />
      ))}
    </View>
  );
}

function ReactionButton({
  emoji,
  onPress,
}: {
  emoji: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('reaction.reactA11y', { emoji })}
      onPress={() => {
        scale.setValue(0.8);
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          friction: 4,
        }).start();
        onPress();
      }}
    >
      <Animated.View
        style={{
          transform: [{ scale }],
          width: 44,
          height: 44,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          ...theme.shadows.sm,
        }}
      >
        <AppText>{emoji}</AppText>
      </Animated.View>
    </Pressable>
  );
}
