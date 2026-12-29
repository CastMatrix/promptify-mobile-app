import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { formatClockTime } from '../../../localization/formatting';
import { SnapVoicePill } from '../../couple/components/SnapVoicePill';
import { initials } from '../../couple/model/initials';
import { isBigEmoji, tickState, type GroupedMessageRow } from '../model/chat';
import type { ChatMessage } from '../model/types';

const ROUND = 22;
const TAIL = 6;
const AVATAR = 30;

/** Text that sits straight on the wallpaper needs more contrast than usual. */
export function useWallpaperInk() {
  const dark = useTheme().mode === 'dark';
  return {
    soft: dark ? 'rgba(247,241,234,0.72)' : 'rgba(44,36,32,0.68)',
    read: dark ? '#C9A9FF' : '#5B21C9',
    error: dark ? '#F87171' : '#B01919',
    glass: dark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.6)',
  };
}

export function PartnerAvatar({
  name,
  uri,
  size,
  online = false,
}: {
  name: string;
  uri?: string | null;
  size: number;
  online?: boolean;
}) {
  const theme = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const dot = Math.round(size * 0.3);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ width: size, height: size }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.primary,
        }}
      >
        <AppText
          color={theme.colors.onPrimary}
          maxFontSizeMultiplier={1}
          style={{
            fontSize: size * 0.38,
            lineHeight: size * 0.5,
            fontWeight: '700',
          }}
        >
          {initials(name)}
        </AppText>
        {uri && uri !== failedUri ? (
          <Image
            source={{ uri }}
            onError={() => setFailedUri(uri)}
            resizeMode="cover"
            style={{ position: 'absolute', width: size, height: size }}
          />
        ) : null}
      </View>
      {online ? (
        <View
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            borderWidth: 2,
            borderColor: theme.colors.surface,
            backgroundColor: theme.colors.success,
          }}
        />
      ) : null}
    </View>
  );
}

export function DayDivider({ label }: { label: string }) {
  const ink = useWallpaperInk();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 14 }}>
      <View
        style={{
          backgroundColor: ink.glass,
          borderRadius: 999,
          paddingHorizontal: 14,
          paddingVertical: 5,
        }}
      >
        <AppText variant="caption" color={ink.soft}>
          {label}
        </AppText>
      </View>
    </View>
  );
}

export function TypingBubble({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl?: string | null;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={`${name} ${t('chat.typing')}`}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        paddingHorizontal: theme.spacing.md,
        paddingTop: 10,
      }}
    >
      <PartnerAvatar name={name} uri={avatarUrl} size={AVATAR} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          height: 42,
          paddingHorizontal: 16,
          borderRadius: ROUND,
          borderBottomLeftRadius: TAIL,
          backgroundColor: theme.colors.surface,
        }}
      >
        {[0, 1, 2].map(index => (
          <TypingDot key={index} index={index} />
        ))}
      </View>
    </View>
  );
}

function TypingDot({ index }: { index: number }) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const lift = useSharedValue(0);
  useEffect(() => {
    if (!reducedMotion) {
      lift.value = withDelay(
        index * 150,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 280 }),
            withTiming(0, { duration: 280 }),
            withTiming(0, { duration: 340 }),
          ),
          -1,
        ),
      );
    }
    return () => cancelAnimation(lift);
  }, [index, lift, reducedMotion]);
  const animated = useAnimatedStyle(() => ({
    opacity: 0.45 + lift.value * 0.55,
    transform: [{ translateY: -5 * lift.value }],
  }));
  return (
    <Animated.View
      style={[
        {
          width: 7,
          height: 7,
          borderRadius: 3.5,
          backgroundColor: theme.colors.primary,
        },
        animated,
      ]}
    />
  );
}

export function MessageBubble({
  row,
  youId,
  partnerName,
  partnerAvatarUrl,
  onOpenMenu,
  onRetry,
}: {
  row: GroupedMessageRow;
  youId: string | null;
  partnerName: string;
  partnerAvatarUrl?: string | null;
  onOpenMenu: (message: ChatMessage) => void;
  onRetry: (message: ChatMessage) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const ink = useWallpaperInk();
  const { message, startsGroup, endsGroup, showMeta } = row;
  const mine = message.senderId === youId;
  const ticks = tickState(message, youId);
  const photo =
    !message.deleted && message.mediaType === 'photo' && message.mediaUrl
      ? message.mediaUrl
      : null;
  const voice =
    !message.deleted && message.mediaType === 'voice' && message.mediaUrl
      ? message.mediaUrl
      : null;
  const bigEmoji =
    !message.deleted && !message.mediaType && isBigEmoji(message.body);
  const bare = bigEmoji || message.deleted;
  const textColor = mine ? theme.colors.onPrimary : theme.colors.text;
  const spokenBody =
    message.mediaType === 'photo'
      ? t('chat.photoMessage')
      : message.mediaType === 'voice'
      ? t('chat.voiceMessage')
      : message.body;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: mine ? 'flex-end' : 'flex-start',
        gap: 8,
        paddingHorizontal: theme.spacing.md,
        paddingTop: startsGroup ? 10 : 3,
      }}
    >
      {mine ? null : (
        <View
          style={{
            width: AVATAR,
            // Keeps the photo level with the bubble, not the time below it.
            marginBottom: showMeta ? 20 : 0,
          }}
        >
          {endsGroup ? (
            <PartnerAvatar
              name={partnerName}
              uri={partnerAvatarUrl}
              size={AVATAR}
            />
          ) : null}
        </View>
      )}
      <View
        style={{
          maxWidth: '78%',
          flexShrink: 1,
          alignItems: mine ? 'flex-end' : 'flex-start',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            message.deleted
              ? t('chat.deletedLabel')
              : mine
              ? t('chat.youSaid', { body: spokenBody })
              : t('chat.partnerSaid', { name: partnerName, body: spokenBody })
          }
          disabled={!mine || message.deleted}
          onLongPress={() => onOpenMenu(message)}
          onPress={() => {
            if (message.failed) {
              onRetry(message);
            }
          }}
          style={({ pressed }) => ({
            opacity: pressed ? 0.82 : message.pending ? 0.65 : 1,
            backgroundColor: bigEmoji
              ? 'transparent'
              : message.deleted
              ? ink.glass
              : mine
              ? theme.colors.primary
              : theme.colors.surface,
            borderTopLeftRadius: mine || startsGroup ? ROUND : TAIL,
            borderBottomLeftRadius: mine ? ROUND : TAIL,
            borderTopRightRadius: !mine || startsGroup ? ROUND : TAIL,
            borderBottomRightRadius: mine ? TAIL : ROUND,
            paddingHorizontal: bigEmoji ? 2 : photo ? 5 : 15,
            paddingVertical: bigEmoji ? 0 : photo ? 5 : 10,
            ...(bare ? null : theme.shadows.sm),
          })}
        >
          {message.deleted ? (
            <AppText
              variant="label"
              color={ink.soft}
              style={{ fontStyle: 'italic', fontWeight: '400' }}
            >
              {t('chat.deletedMessage')}
            </AppText>
          ) : (
            <>
              {photo ? (
                <Image
                  source={{ uri: photo }}
                  resizeMode="cover"
                  style={{
                    width: 230,
                    height: 270,
                    borderRadius: ROUND - 5,
                  }}
                />
              ) : null}
              {voice ? (
                <View style={{ width: 214 }}>
                  <SnapVoicePill
                    uri={voice}
                    durationMs={message.voiceDurationMs ?? 0}
                    waveform={[]}
                    inkColor={textColor}
                    buttonColor={mine ? theme.colors.onPrimary : undefined}
                    buttonInkColor={mine ? theme.colors.primary : undefined}
                  />
                </View>
              ) : null}
              {message.body ? (
                <AppText
                  color={textColor}
                  style={[
                    bigEmoji ? { fontSize: 46, lineHeight: 58 } : null,
                    photo
                      ? { paddingHorizontal: 10, paddingVertical: 7 }
                      : null,
                    voice ? { paddingTop: 8 } : null,
                  ]}
                >
                  {message.body}
                </AppText>
              ) : null}
            </>
          )}
        </Pressable>

        {message.failed ? (
          <AppText
            variant="caption"
            color={ink.error}
            style={{ paddingTop: 4, paddingHorizontal: 6 }}
          >
            {t('chat.failedRetry')}
          </AppText>
        ) : showMeta ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              height: 16,
              marginTop: 4,
              paddingHorizontal: 6,
            }}
          >
            <AppText
              variant="caption"
              color={ink.soft}
              style={{ fontSize: 11, fontWeight: '500' }}
            >
              {message.edited && !message.deleted
                ? `${t('chat.edited')} · ${formatClockTime(message.createdAt)}`
                : formatClockTime(message.createdAt)}
            </AppText>
            {mine && !message.deleted ? (
              <AppText
                variant="caption"
                color={ticks === 'read' ? ink.read : ink.soft}
                style={{ fontSize: 11, letterSpacing: -2, paddingRight: 2 }}
              >
                {ticks === 'read' || ticks === 'delivered' ? '✓✓' : '✓'}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
