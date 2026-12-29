import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import {
  WISH_STATUSES,
  wishDaysUntil,
  type WishView,
} from '../../model/wishlist';
import { HAND_BOLD } from '../moments/momentUi';
import { PressScale } from '../moments/motion';
import { DreamCategoryArt } from './DreamCategoryArt';
import { CATEGORY_TINT, REACTION_GLYPH } from './wishlistUi';

const PAPER = '#FFFDF8';
const PAPER_INK = '#2C2420';
const PAPER_SOFT = '#7A6A60';
const TILTS = [-2, 1.6, 1.2, -1.5] as const;
const PHOTO_HEIGHTS = [172, 134, 142, 176] as const;

/** A dream pinned to the board as a taped, slightly crooked Polaroid. */
export function DreamCard({
  wish,
  partnerName,
  index,
  onPress,
}: {
  wish: WishView;
  partnerName: string;
  index: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const look = CATEGORY_TINT[wish.category];
  const days = wish.targetDate
    ? wishDaysUntil(wish.targetDate, new Date())
    : null;
  const lived = wish.status === 'completed';
  const phase = WISH_STATUSES.indexOf(wish.status);
  const owner =
    wish.addedBy === 'both'
      ? t('wishlist.addedBoth')
      : wish.addedBy === 'me'
      ? t('wishlist.addedMe')
      : t('wishlist.addedPartner', { partner: partnerName });
  const reaction = wish.reactions[0];
  const when =
    lived || days === null
      ? null
      : days === 0
      ? t('wishlist.countdownToday')
      : days > 0
      ? t('wishlist.countdown', { count: days })
      : t('wishlist.countdownPast');

  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(Math.min(index, 6) * 60).duration(320)
      }
    >
      <View style={{ transform: [{ rotate: `${TILTS[index % 4]}deg` }] }}>
        <PressScale
          onPress={onPress}
          accessibilityLabel={`${wish.title}, ${t(
            `wishlist.statuses.${wish.status}`,
          )}`}
          style={{
            backgroundColor: PAPER,
            borderRadius: 6,
            padding: 8,
            paddingBottom: 14,
            ...theme.shadows.md,
          }}
        >
          <View style={{ borderRadius: 3, overflow: 'hidden' }}>
            {wish.coverUrl ? (
              <Image
                source={{ uri: wish.coverUrl }}
                resizeMode="cover"
                style={{ width: '100%', height: PHOTO_HEIGHTS[index % 4] }}
              />
            ) : (
              <DreamCategoryArt
                category={wish.category}
                height={PHOTO_HEIGHTS[index % 4]}
              />
            )}
            {wish.mutual || reaction ? (
              <View
                style={{
                  position: 'absolute',
                  right: 6,
                  bottom: 6,
                  borderRadius: 14,
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  backgroundColor: 'rgba(255,255,255,0.92)',
                }}
              >
                <AppText style={{ fontSize: 13, lineHeight: 18 }}>
                  {`${wish.mutual ? '💞' : ''}${
                    reaction ? REACTION_GLYPH[reaction.reaction] : ''
                  }`}
                </AppText>
              </View>
            ) : null}
            {lived ? (
              <View
                style={{
                  position: 'absolute',
                  left: 6,
                  bottom: 6,
                  borderWidth: 2,
                  borderColor: '#FFFFFF',
                  borderRadius: 6,
                  paddingHorizontal: 6,
                  backgroundColor: 'rgba(47,107,69,0.85)',
                  transform: [{ rotate: '-6deg' }],
                }}
              >
                <AppText
                  color="#FFFFFF"
                  style={{
                    fontFamily: HAND_BOLD,
                    fontWeight: 'normal',
                    fontSize: 18,
                    lineHeight: 23,
                  }}
                >
                  {t('wishlist.board.lived')}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={{ paddingTop: 10, paddingHorizontal: 4, gap: 4 }}>
            <AppText
              color={PAPER_INK}
              numberOfLines={3}
              style={{
                fontFamily: HAND_BOLD,
                fontWeight: 'normal',
                fontSize: 24,
                lineHeight: 26,
              }}
            >
              {wish.title}
            </AppText>
            {wish.location ? (
              <AppText variant="caption" color={PAPER_SOFT} numberOfLines={1}>
                {`📍 ${wish.location}`}
              </AppText>
            ) : null}
            {when ? (
              <AppText variant="caption" color={look.ink} numberOfLines={1}>
                {when}
              </AppText>
            ) : null}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingTop: 4,
              }}
            >
              {WISH_STATUSES.map((status, step) => (
                <View
                  key={status}
                  style={{
                    width: step === phase ? 16 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: step <= phase ? look.accent : '#E8DED4',
                  }}
                />
              ))}
            </View>
            <AppText variant="caption" color={PAPER_SOFT} numberOfLines={1}>
              {t(`wishlist.statuses.${wish.status}`)}
            </AppText>
            <AppText variant="caption" color={PAPER_SOFT} numberOfLines={1}>
              {owner}
            </AppText>
          </View>
        </PressScale>
        <Tape color={look.accent} tilt={index % 2 === 0 ? -5 : 4} />
      </View>
    </Animated.View>
  );
}

/** The empty frame at the end of the board, waiting for the next dream. */
export function BlankDreamCard({
  index,
  onPress,
}: {
  index: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ transform: [{ rotate: `${TILTS[index % 4]}deg` }] }}>
      <PressScale
        accessibilityLabel={t('wishlist.addWish')}
        onPress={onPress}
        style={{
          minHeight: 172,
          borderRadius: 6,
          borderWidth: 2,
          borderStyle: 'dashed',
          borderColor: theme.colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          padding: theme.spacing.md,
          gap: 4,
        }}
      >
        <AppText style={{ fontSize: 28, lineHeight: 36 }}>💭</AppText>
        <AppText
          align="center"
          style={{
            fontFamily: HAND_BOLD,
            fontWeight: 'normal',
            fontSize: 24,
            lineHeight: 27,
          }}
        >
          {t('wishlist.board.blank')}
        </AppText>
      </PressScale>
    </View>
  );
}

function Tape({ color, tilt }: { color: string; tilt: number }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -8,
        alignSelf: 'center',
        width: 58,
        height: 18,
        backgroundColor: color,
        opacity: 0.55,
        transform: [{ rotate: `${tilt}deg` }],
      }}
    />
  );
}
