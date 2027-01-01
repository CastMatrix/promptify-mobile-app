import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { PortraitId } from '../model/types';

/** The first letter of the name, shown when there is no photo. */
function firstLetter(name: string): string {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : '?';
}

export const PORTRAIT_LOOKS: {
  id: PortraitId;
  color: string;
  ink: string;
}[] = [
  { id: 'coral', color: '#FF6B6B', ink: '#FFF8F2' },
  { id: 'lavender', color: '#DBC1F8', ink: '#2C2420' },
  { id: 'butter', color: '#FFD166', ink: '#2C2420' },
  { id: 'peach', color: '#FFB4A2', ink: '#2C2420' },
  { id: 'ink', color: '#2C2420', ink: '#FFF8F2' },
  { id: 'sea', color: '#7EB6D9', ink: '#102033' },
];

const fallbackLook = PORTRAIT_LOOKS[0] ?? {
  id: 'coral' as const,
  color: '#FF6B6B',
  ink: '#FFF8F2',
};

function lookFor(id: PortraitId) {
  return PORTRAIT_LOOKS.find(item => item.id === id) ?? fallbackLook;
}

interface CouplePortraitProps {
  you: string;
  partner: string;
  yourPortrait: PortraitId;
  partnerPortrait: PortraitId;
  yourImageUrl?: string | null;
  partnerImageUrl?: string | null;
  size?: number;
  ringColor?: string;
  onEditOwn?: () => void;
  onPartnerPress?: () => void;
  /** The pencil badge on your photo. Defaults on; compact headers turn it off. */
  showEditBadge?: boolean;
  /** A green dot on the partner's photo while they are online. */
  partnerOnline?: boolean;
  partnerOnlineLabel?: string;
}

export function CouplePortrait({
  you,
  partner,
  yourPortrait,
  partnerPortrait,
  yourImageUrl,
  partnerImageUrl,
  size = 72,
  ringColor,
  onEditOwn,
  onPartnerPress,
  showEditBadge = true,
  partnerOnline = false,
  partnerOnlineLabel,
}: CouplePortraitProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const overlap = Math.round(size * 0.22);
  const width = size * 2 - overlap;
  const yours = lookFor(yourPortrait);
  const theirs = lookFor(partnerPortrait);

  return (
    <View style={{ width, height: size }}>
      <Circle
        name={you}
        mark={firstLetter(you)}
        imageUrl={yourImageUrl}
        color={yours.color}
        ink={yours.ink}
        size={size}
        ringColor={ringColor}
        left={0}
        front
        showBadge={showEditBadge}
        onPress={onEditOwn}
        label={
          onEditOwn
            ? t('widgets.yourPhotoA11y')
            : t('widgets.namePhotoA11y', { name: you })
        }
      />
      <Circle
        name={partner}
        mark={firstLetter(partner)}
        imageUrl={partnerImageUrl}
        color={theirs.color}
        ink={theirs.ink}
        size={size}
        ringColor={ringColor}
        left={size - overlap}
        onPress={onPartnerPress}
        online={partnerOnline}
        onlineColor={theme.colors.success}
        label={
          partnerOnline && partnerOnlineLabel
            ? `${t('widgets.namePhotoA11y', {
                name: partner,
              })}, ${partnerOnlineLabel}`
            : t('widgets.namePhotoA11y', { name: partner })
        }
      />
    </View>
  );
}

function Circle({
  name,
  mark,
  imageUrl,
  color,
  ink,
  size,
  ringColor,
  left,
  front,
  showBadge,
  online = false,
  onlineColor,
  onPress,
  label,
}: {
  name: string;
  mark: string;
  imageUrl?: string | null;
  color: string;
  ink: string;
  size: number;
  ringColor?: string;
  left: number;
  front?: boolean;
  showBadge?: boolean;
  online?: boolean;
  onlineColor?: string;
  onPress?: () => void;
  label: string;
}) {
  const { t } = useTranslation();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;
  const disc = (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          borderWidth: ringColor ? (front ? 3 : 2) : 0,
          borderColor: ringColor,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {showImage ? (
          <Image
            source={{ uri: imageUrl ?? undefined }}
            onError={() => setFailedUrl(imageUrl ?? null)}
            accessibilityLabel={t('widgets.namePhotoA11y', { name })}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
            }}
            resizeMode="cover"
          />
        ) : (
          <AppText variant={size >= 64 ? 'title' : 'label'} color={ink}>
            {mark}
          </AppText>
        )}
      </View>
      {front && onPress && showBadge ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: size >= 64 ? 22 : 16,
            height: size >= 64 ? 22 : 16,
            borderRadius: size >= 64 ? 11 : 8,
            backgroundColor: '#FF6B6B',
            borderWidth: ringColor ? 2 : 0,
            borderColor: ringColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="caption" color="#FFF8F2">
            ✎
          </AppText>
        </View>
      ) : null}
      {online ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: size >= 64 ? 16 : 12,
            height: size >= 64 ? 16 : 12,
            borderRadius: size >= 64 ? 8 : 6,
            backgroundColor: onlineColor ?? '#16A34A',
            borderWidth: ringColor ? 2 : 0,
            borderColor: ringColor,
          }}
        />
      ) : null}
    </View>
  );

  const position = {
    position: 'absolute' as const,
    left,
    top: 0,
    zIndex: front ? 2 : 1,
  };

  if (!onPress) {
    return (
      <View
        accessibilityRole="image"
        accessibilityLabel={label}
        style={position}
      >
        {disc}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={position}
    >
      {disc}
    </Pressable>
  );
}
