import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '../../../shared/hooks/useResponsive';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';

interface WidgetBloomPopupProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function WidgetBloomPopup({
  visible,
  onClose,
  children,
}: WidgetBloomPopupProps) {
  const responsive = useResponsive();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(visible);
  const scale = useRef(new Animated.Value(0.86)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  if (visible && !shown) {
    setShown(true);
  }

  useLayoutEffect(() => {
    if (!shown) {
      return undefined;
    }
    if (reducedMotion) {
      scale.setValue(1);
      opacity.setValue(visible ? 1 : 0);
      backdrop.setValue(visible ? 1 : 0);
      if (!visible) {
        setShown(false);
      }
      return undefined;
    }
    if (visible) {
      scale.setValue(0.72);
      opacity.setValue(0);
      backdrop.setValue(0);
      const bloom = Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: 160,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.04,
            duration: 170,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]);
      bloom.start();
      return () => bloom.stop();
    }
    const close = Animated.parallel([
      Animated.timing(backdrop, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 120,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.78,
        duration: 140,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);
    close.start(({ finished }) => {
      if (finished) {
        setShown(false);
      }
    });
    return () => close.stop();
  }, [backdrop, opacity, reducedMotion, scale, shown, visible]);

  if (!shown) {
    return null;
  }

  const cardWidth = Math.min(300, responsive.width - 32);

  return (
    <View
      style={[styles.stage, { paddingRight: responsive.horizontalPadding }]}
      pointerEvents="box-none"
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.backdrop, { opacity: backdrop }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('today.closeWidgetLabel')}
        onPress={onClose}
        style={styles.dismiss}
      />
      <Animated.View
        style={{
          width: cardWidth,
          opacity,
          transformOrigin: 'right top',
          transform: [{ scale }],
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 8,
    elevation: 8,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingTop: 6,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(18, 18, 22, 0.28)',
  },
  dismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
