import { useEffect, useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppIcon, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import triviaArt from '../../../assets/images/play-trivia1.png';
import { formatNumber } from '../../../localization/formatting';
import { HAND_BOLD, JOURNAL_SERIF } from './moments/momentUi';
import { PressScale } from './moments/motion';
import { TriviaHeart, TriviaMark } from './TriviaMark';

const TILES = [
  { light: '#F4ECFF', dark: '#32284C', ink: '#3C286C', glow: '#8E54F8' },
  { light: '#FFE8F1', dark: '#4A2C3A', ink: '#6E2844', glow: '#E36B92' },
  { light: '#E6F5FF', dark: '#243646', ink: '#1C4664', glow: '#3A8FBF' },
  { light: '#FFF4D4', dark: '#433820', ink: '#5C4210', glow: '#C8961A' },
] as const;

const STAR =
  'M12 2.4 14.4 8l6 .5-4.6 3.9 1.4 5.8L12 15.4 6.8 18.2 8.2 12.4 3.6 8.5l6-.5Z';

export function TriviaHeader({
  title,
  backLabel,
  onBack,
  trailing,
}: {
  title: string;
  backLabel: string;
  onBack: () => void;
  trailing?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
      }}
    >
      <PressScale
        accessibilityLabel={backLabel}
        onPress={onBack}
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor:
            theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
        }}
      >
        <AppIcon name="chevronLeft" size="lg" color={theme.colors.text} />
      </PressScale>
      <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </AppText>
      {trailing}
    </View>
  );
}

/** Tap the mark to read the rule or choice without leaving the screen. */
export function TriviaTip({
  label,
  title,
  body,
}: {
  label: string;
  title: string;
  body: string;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor:
            theme.mode === 'dark'
              ? 'rgba(255,255,255,0.1)'
              : 'rgba(255,255,255,0.72)',
        }}
      >
        <AppText
          style={{
            fontSize: 14,
            lineHeight: 18,
            fontWeight: '700',
            color: theme.colors.primary,
          }}
        >
          i
        </AppText>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => setOpen(false)}
          style={{
            flex: 1,
            backgroundColor: theme.colors.overlay,
            justifyContent: 'center',
            padding: 28,
          }}
        >
          <Pressable
            onPress={() => undefined}
            style={{
              borderRadius: 22,
              paddingHorizontal: 18,
              paddingVertical: 16,
              backgroundColor: theme.mode === 'dark' ? '#2A2440' : '#FFF8EC',
              gap: 8,
            }}
          >
            <AppText variant="title">{title}</AppText>
            <AppText color={theme.colors.textSecondary}>{body}</AppText>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function ScoreDuel({
  youLabel,
  partnerLabel,
  yourScore,
  partnerScore,
  caption,
}: {
  youLabel: string;
  partnerLabel: string;
  yourScore: number;
  partnerScore: number;
  caption?: string;
}) {
  const theme = useTheme();
  const dark = theme.mode === 'dark';
  return (
    <View style={{ gap: 8 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: 10,
        }}
      >
        <ScorePod
          name={youLabel}
          score={yourScore}
          wash={dark ? '#3A2E58' : '#F3ECFF'}
          ink={dark ? '#F4EEFF' : '#3C286C'}
        />
        <View style={{ justifyContent: 'center', paddingHorizontal: 2 }}>
          <TriviaHeart size={18} />
        </View>
        <ScorePod
          name={partnerLabel}
          score={partnerScore}
          wash={dark ? '#4A3140' : '#FFE8F1'}
          ink={dark ? '#FFE8F1' : '#6E2844'}
        />
      </View>
      {caption ? (
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          align="center"
        >
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

function ScorePod({
  name,
  score,
  wash,
  ink,
}: {
  name: string;
  score: number;
  wash: string;
  ink: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        borderRadius: 22,
        backgroundColor: wash,
        paddingVertical: 12,
        paddingHorizontal: 14,
        gap: 2,
      }}
    >
      <AppText
        numberOfLines={1}
        style={{
          fontSize: 15,
          lineHeight: 20,
          fontWeight: '700',
          color: ink,
        }}
      >
        {name}
      </AppText>
      <AppText
        style={{
          fontSize: 28,
          lineHeight: 34,
          fontWeight: '700',
          color: ink,
        }}
      >
        {formatNumber(score)}
      </AppText>
    </View>
  );
}

export function QuestionBeads({
  total,
  current,
  revealed,
}: {
  total: number;
  current: number;
  revealed: boolean;
}) {
  const theme = useTheme();
  if (total <= 0) {
    return null;
  }
  const doneThrough = revealed ? current : current - 1;
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {Array.from({ length: total }, (_, index) => {
        const done = index <= doneThrough;
        const active = index === current && !revealed;
        return (
          <View
            key={index}
            style={{
              width: active ? 18 : 10,
              height: 10,
              borderRadius: 5,
              backgroundColor:
                done || active
                  ? theme.colors.primary
                  : theme.mode === 'dark'
                  ? 'rgba(255,255,255,0.18)'
                  : 'rgba(142,84,248,0.22)',
            }}
          />
        );
      })}
    </View>
  );
}

export function QuestionCard({
  category,
  prompt,
  step,
}: {
  category: string;
  prompt: string;
  step: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: theme.mode === 'dark' ? '#1A1430' : '#2C2154',
        paddingHorizontal: 22,
        paddingTop: 20,
        paddingBottom: 24,
        minHeight: 168,
        ...theme.shadows.md,
      }}
    >
      <Svg
        width={160}
        height={120}
        style={{ position: 'absolute', right: -8, top: -10, opacity: 0.35 }}
      >
        <Path d={STAR} fill="#F6D27A" transform="translate(78 8) scale(1.1)" />
        <Path d={STAR} fill="#E8B7FF" transform="translate(18 42) scale(0.7)" />
        <Circle cx="118" cy="78" r="18" fill="#8E54F8" opacity={0.55} />
      </Svg>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        {category ? (
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: 'rgba(246,210,122,0.18)',
            }}
          >
            <AppText
              numberOfLines={1}
              style={{
                color: '#F6D27A',
                fontSize: 13,
                lineHeight: 18,
                fontWeight: '600',
                letterSpacing: 0.3,
              }}
            >
              {category}
            </AppText>
          </View>
        ) : (
          <View />
        )}
        <AppText
          style={{
            color: 'rgba(255,255,255,0.72)',
            fontSize: 13,
            lineHeight: 18,
            fontWeight: '600',
          }}
        >
          {step}
        </AppText>
      </View>
      <AppText
        style={{
          marginTop: 16,
          color: '#FFFFFF',
          fontFamily: JOURNAL_SERIF,
          fontSize: 26,
          lineHeight: 34,
        }}
      >
        {prompt}
      </AppText>
    </View>
  );
}

export function AnswerTile({
  index,
  option,
  width,
  dimmed,
  locked,
  selected,
  correct,
  wrong,
  marks,
  onPress,
}: {
  index: number;
  option: string;
  width: number;
  dimmed: boolean;
  locked: boolean;
  selected: boolean;
  correct: boolean;
  wrong: boolean;
  marks: string[];
  onPress: () => void;
}) {
  const theme = useTheme();
  const look = TILES[index % TILES.length] ?? {
    light: '#F4ECFF',
    dark: '#32284C',
    ink: '#3C286C',
    glow: '#8E54F8',
  };
  const dark = theme.mode === 'dark';
  const wash = correct
    ? dark
      ? '#4A3C18'
      : '#FFE7A3'
    : wrong
    ? dark
      ? '#4A2830'
      : '#FFD6DE'
    : dark
    ? look.dark
    : look.light;
  const ink = correct
    ? dark
      ? '#FFE7A3'
      : '#5C4210'
    : dark
    ? '#F7F1EA'
    : look.ink;
  const letter = String.fromCharCode(65 + (index % 26));

  return (
    <PressScale
      disabled={locked}
      accessibilityLabel={option}
      accessibilityState={{ disabled: locked, selected }}
      onPress={onPress}
      containerStyle={{ width }}
      style={{
        minHeight: 76,
        borderRadius: 22,
        paddingVertical: 14,
        paddingHorizontal: 12,
        backgroundColor: wash,
        borderWidth: selected || correct ? 2 : 0,
        borderColor: correct ? '#E0B03A' : look.glow,
        opacity: dimmed ? 0.45 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: correct ? '#E0B03A' : look.glow,
        }}
      >
        {correct ? (
          <AppIcon name="check" size="sm" color="#FFFFFF" />
        ) : (
          <AppText
            style={{
              color: '#FFFFFF',
              fontSize: 14,
              lineHeight: 18,
              fontWeight: '700',
            }}
          >
            {letter}
          </AppText>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText
          numberOfLines={3}
          style={{
            color: ink,
            fontSize: 17,
            lineHeight: 22,
            fontWeight: '700',
          }}
        >
          {option}
        </AppText>
        {marks.length > 0 ? (
          <AppText
            numberOfLines={1}
            style={{
              color: ink,
              fontSize: 12,
              lineHeight: 16,
              fontWeight: '600',
              opacity: 0.8,
            }}
          >
            {marks.join(' · ')}
          </AppText>
        ) : null}
      </View>
    </PressScale>
  );
}

export function StatusRibbon({
  children,
  waiting,
}: {
  children: string;
  waiting?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor:
          theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
      }}
    >
      {waiting ? (
        <WaitingDots />
      ) : (
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: theme.colors.primary,
          }}
        />
      )}
      <AppText
        style={{
          flex: 1,
          fontSize: 15,
          lineHeight: 20,
          fontWeight: '700',
          color: theme.colors.text,
        }}
      >
        {children}
      </AppText>
    </View>
  );
}

function WaitingDots() {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      <PulseDot delay={0} />
      <PulseDot delay={140} />
      <PulseDot delay={280} />
    </View>
  );
}

function PulseDot({ delay }: { delay: number }) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.35);
  useEffect(() => {
    if (!reducedMotion) {
      opacity.value = withDelay(
        delay,
        withRepeat(
          withTiming(1, { duration: 520, easing: Easing.inOut(Easing.quad) }),
          -1,
          true,
        ),
      );
    }
    return () => cancelAnimation(opacity);
  }, [delay, opacity, reducedMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[
        {
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: '#8E54F8',
        },
        animated,
      ]}
    />
  );
}

export function VerdictCard({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 4, paddingHorizontal: 4 }}>
      <AppText variant="title" align="center">
        {title}
      </AppText>
      {detail ? (
        <AppText align="center" color={theme.colors.textSecondary}>
          {detail}
        </AppText>
      ) : null}
    </View>
  );
}

export function GameButton({
  label,
  disabled,
  onPress,
  quiet,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
  quiet?: boolean;
}) {
  const theme = useTheme();
  return (
    <PressScale
      disabled={disabled}
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={onPress}
      containerStyle={{ alignSelf: 'stretch' }}
      style={{
        minHeight: quiet ? 44 : 54,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        backgroundColor: quiet
          ? 'transparent'
          : disabled
          ? theme.colors.disabled
          : theme.colors.primary,
        opacity: disabled && quiet ? 0.45 : 1,
      }}
    >
      <AppText
        style={{
          color: quiet
            ? theme.colors.textSecondary
            : disabled
            ? theme.colors.onDisabled
            : '#FFFFFF',
          fontSize: quiet ? 16 : 17,
          lineHeight: 22,
          fontWeight: '700',
        }}
      >
        {label}
      </AppText>
    </PressScale>
  );
}

export function LobbyHero({
  hint,
  children,
}: {
  hint: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingTop: 4 }}>
      <Image
        source={triviaArt}
        accessibilityIgnoresInvertColors
        style={{ width: 168, height: 168 }}
        resizeMode="contain"
      />
      <AppText
        align="center"
        style={{
          fontFamily: JOURNAL_SERIF,
          fontSize: 22,
          lineHeight: 30,
          color: theme.colors.text,
          paddingHorizontal: 8,
        }}
      >
        {hint}
      </AppText>
      {children}
    </View>
  );
}

export function FinishStage({ title, line }: { title: string; line: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        alignItems: 'center',
        borderRadius: 28,
        paddingVertical: 28,
        paddingHorizontal: 20,
        backgroundColor: theme.mode === 'dark' ? '#1A1430' : '#2C2154',
        gap: 8,
      }}
    >
      <TriviaMark name="trophy" size={56} />
      <AppText
        align="center"
        style={{
          fontFamily: HAND_BOLD,
          fontSize: 34,
          lineHeight: 40,
          color: '#FFFFFF',
          alignSelf: 'stretch',
        }}
      >
        {title}
      </AppText>
      <AppText align="center" style={{ color: 'rgba(255,255,255,0.78)' }}>
        {line}
      </AppText>
    </View>
  );
}
