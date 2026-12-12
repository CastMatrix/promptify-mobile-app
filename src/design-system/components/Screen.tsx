import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  type ViewProps,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { useResponsive } from '../../shared/hooks/useResponsive';
import { useTheme } from '../themes/ThemeContext';

type ScreenEdge = 'top' | 'bottom' | 'left' | 'right';

const ScreenOverlayContext = createContext<(node: ReactNode) => void>(
  () => undefined,
);

export function useScreenOverlay(): (node: ReactNode) => void {
  return useContext(ScreenOverlayContext);
}

interface ScreenProps extends ViewProps {
  scroll?: boolean;
  edges?: readonly ScreenEdge[];
  backdrop?: ReactNode;
  /** Tab screens: pad the scroll bottom clear of the floating tab bar overlay. */
  tabBarInset?: boolean;
}

/** Height of the floating tab bar pill (see FloatingTabBar). */
const TAB_BAR_HEIGHT = 74;

export function Screen({
  children,
  scroll = true,
  edges = ['top', 'bottom', 'left', 'right'],
  backdrop,
  tabBarInset = false,
  style,
  ...props
}: ScreenProps) {
  const theme = useTheme();
  const responsive = useResponsive();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [overlay, setOverlay] = useState<ReactNode>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', event => {
      const keyboardTop = event.endCoordinates.screenY;
      setKeyboardHeight(event.endCoordinates.height);
      const input = TextInput.State.currentlyFocusedInput();
      if (!input) {
        return;
      }
      setTimeout(() => {
        input.measureInWindow((_x, y, _width, height) => {
          const overlap = y + height + theme.spacing.lg - keyboardTop;
          if (overlap > 0) {
            scrollRef.current?.scrollTo({
              y: scrollY.current + overlap,
              animated: true,
            });
          }
        });
      }, 60);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [theme.spacing.lg]);
  const content = (
    <View
      style={[
        {
          width: '100%',
          maxWidth: responsive.contentMaxWidth,
          alignSelf: 'center',
          paddingHorizontal: responsive.horizontalPadding,
          paddingVertical: theme.spacing.xl,
          ...(tabBarInset
            ? {
                paddingBottom:
                  insets.bottom +
                  theme.spacing.sm +
                  TAB_BAR_HEIGHT +
                  theme.spacing.lg,
              }
            : null),
          gap: theme.spacing.lg,
          flexGrow: 1,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );

  return (
    <ScreenOverlayContext.Provider value={setOverlay}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        edges={edges}
      >
        {backdrop}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {scroll ? (
            <ScrollView
              ref={scrollRef}
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={event => {
                scrollY.current = event.nativeEvent.contentOffset.y;
              }}
              contentContainerStyle={{
                flexGrow: 1,
                paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0,
              }}
            >
              {content}
            </ScrollView>
          ) : (
            content
          )}
        </KeyboardAvoidingView>
        {overlay ? (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
            }}
          >
            {overlay}
          </View>
        ) : null}
      </SafeAreaView>
    </ScreenOverlayContext.Provider>
  );
}
