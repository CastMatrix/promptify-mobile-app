import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';

import { useReducedMotion } from '../../shared/hooks/useReducedMotion';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

interface OverlayProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function AppModal({ visible, title, onClose, children }: OverlayProps) {
  const theme = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close dialog"
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: theme.colors.overlay,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        }}
      >
        <View
          accessibilityViewIsModal
          onStartShouldSetResponder={() => true}
          style={{
            backgroundColor: theme.colors.background,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.xl,
            gap: theme.spacing.lg,
          }}
        >
          <AppText variant="title">{title}</AppText>
          {children}
        </View>
      </Pressable>
    </Modal>
  );
}

export function AppBottomSheet({
  visible,
  title,
  onClose,
  children,
}: OverlayProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityLabel="Close sheet"
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: theme.colors.overlay,
          justifyContent: 'flex-end',
        }}
      >
        <Animated.View
          entering={reducedMotion ? undefined : SlideInDown.duration(220)}
        >
          <Pressable
            onPress={() => undefined}
            style={{
              backgroundColor: theme.colors.background,
              borderTopLeftRadius: theme.radius.xl,
              borderTopRightRadius: theme.radius.xl,
              padding: theme.spacing.xl,
              gap: theme.spacing.lg,
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: theme.colors.border,
                alignSelf: 'center',
              }}
            />
            <AppText variant="title">{title}</AppText>
            {children}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
