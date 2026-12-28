import { Image, StyleSheet, View, type TextStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { MomentCategory, MomentTemplate } from '../../model/moment';
import { CategoryArt } from './CategoryArt';
import { HAND_BOLD, HAND_REGULAR, JOURNAL_SERIF } from './momentUi';

const PAPER: Record<
  MomentTemplate,
  { background: string; ink: string; soft: string }
> = {
  polaroid: { background: '#FFFFFF', ink: '#2C2420', soft: '#7D6B60' },
  vintage: { background: '#F0DFBB', ink: '#4A3420', soft: '#7B6040' },
  dreamy: { background: '#FBE4F1', ink: '#4B2A63', soft: '#80608F' },
};

/** Spots along the photo's edges ("down" is a share of its height), clear of the words. */
const STICKER_SPOTS = [
  { down: -0.04, right: -4, rotate: '14deg' },
  { down: 0.8, left: -8, rotate: '-16deg' },
  { down: 0.16, left: -8, rotate: '-10deg' },
  { down: 0.82, right: -4, rotate: '10deg' },
  { down: 0.4, right: -8, rotate: '18deg' },
  { down: -0.05, left: '22%', rotate: '-6deg' },
] as const;

/** One moment dressed in its chosen template. */
export function KeepsakeCard({
  template,
  category,
  title,
  note,
  detail,
  photoUrl,
  stickers,
  compact = false,
}: {
  template: MomentTemplate;
  category: MomentCategory;
  title: string;
  note?: string | null;
  detail: string;
  photoUrl: string | null;
  stickers: string[];
  compact?: boolean;
}) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const paper = PAPER[template];
  const photoHeight = compact ? 112 : 220;
  const pad = compact ? 8 : 14;

  const titleSize = compact ? 20 : 30;
  const titleStyle: TextStyle =
    template === 'vintage'
      ? {
          fontFamily: JOURNAL_SERIF,
          fontSize: titleSize - 5,
          lineHeight: titleSize + 2,
        }
      : {
          fontFamily: HAND_BOLD,
          fontWeight: 'normal',
          fontSize: titleSize,
          lineHeight: titleSize * 1.15,
        };

  return (
    <View
      style={{
        backgroundColor: paper.background,
        borderRadius: { polaroid: 4, vintage: 3, dreamy: 24 }[template],
        padding: pad,
        paddingBottom: template === 'polaroid' ? pad * 1.6 : pad,
        ...theme.shadows.md,
      }}
    >
      {template === 'dreamy' ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: 24, overflow: 'hidden' },
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="dream" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FFD9E6" />
                <Stop offset="0.55" stopColor="#EBD9FF" />
                <Stop offset="1" stopColor="#D5E6FF" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#dream)" />
          </Svg>
        </View>
      ) : null}
      {template === 'vintage' ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            bottom: 4,
            left: 4,
            borderWidth: 1,
            borderColor: 'rgba(110,78,40,0.4)',
          }}
        />
      ) : null}

      <View
        style={{
          height: photoHeight,
          overflow: 'hidden',
          borderRadius: { polaroid: 2, vintage: 1, dreamy: 18 }[template],
          borderWidth: { polaroid: 0, vintage: compact ? 3 : 5, dreamy: 2 }[
            template
          ],
          borderColor: template === 'vintage' ? '#FBF3DF' : '#FFFFFF',
        }}
      >
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            accessibilityLabel={title}
            resizeMode="cover"
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <CategoryArt category={category} height={photoHeight} />
        )}
        {template === 'vintage' ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(140,92,38,0.24)' },
            ]}
          />
        ) : null}
      </View>
      {template === 'vintage' ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: compact ? -5 : -8,
            alignSelf: 'center',
            width: compact ? 46 : 84,
            height: compact ? 14 : 22,
            backgroundColor: 'rgba(214,184,120,0.85)',
            transform: [{ rotate: '-3deg' }],
          }}
        />
      ) : null}

      <View style={{ paddingTop: compact ? 6 : 12, gap: compact ? 0 : 4 }}>
        <AppText
          color={paper.ink}
          align={template === 'vintage' ? 'left' : 'center'}
          numberOfLines={compact ? 1 : 2}
          style={titleStyle}
        >
          {title}
        </AppText>
        {note && !compact ? (
          <AppText
            color={paper.ink}
            align={template === 'vintage' ? 'left' : 'center'}
            numberOfLines={3}
            style={
              template === 'vintage'
                ? { fontFamily: JOURNAL_SERIF, fontSize: 15 }
                : { fontFamily: HAND_REGULAR, fontSize: 21 }
            }
          >
            {note}
          </AppText>
        ) : null}
        <AppText
          variant="caption"
          color={paper.soft}
          align={template === 'vintage' ? 'left' : 'center'}
          numberOfLines={1}
        >
          {detail}
        </AppText>
      </View>

      {stickers.slice(0, STICKER_SPOTS.length).map((sticker, index) => {
        const { rotate, down, ...side } = STICKER_SPOTS[index]!;
        const size = compact ? 20 : 34;
        return (
          <Animated.View
            key={sticker}
            pointerEvents="none"
            entering={
              reducedMotion || compact
                ? undefined
                : ZoomIn.springify().damping(9)
            }
            style={{ position: 'absolute', top: down * photoHeight, ...side }}
          >
            <AppText
              style={{
                fontSize: size,
                lineHeight: size * 1.3,
                transform: [{ rotate }],
              }}
            >
              {sticker}
            </AppText>
          </Animated.View>
        );
      })}
    </View>
  );
}
