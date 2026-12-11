import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { initials } from '../model/initials';
import type { PortraitId } from '../model/types';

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
  ringColor: string;
  onEditOwn?: () => void;
  onPartnerPress?: () => void;
  /** The pencil badge on your photo. Defaults on; compact headers turn it off. */
  showEditBadge?: boolean;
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
}: CouplePortraitProps) {
  const { t } = useTranslation();
  const overlap = Math.round(size * 0.22);
  const width = size * 2 - overlap;
  const yours = lookFor(yourPortrait);
  const theirs = lookFor(partnerPortrait);

  return (
    <View style={{ width, height: size }}>
      <Circle
        name={you}
        mark={initials(you)}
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
        mark={initials(partner)}
        imageUrl={partnerImageUrl}
        color={theirs.color}
        ink={theirs.ink}
        size={size}
        ringColor={ringColor}
        left={size - overlap}
        onPress={onPartnerPress}
        label={t('widgets.namePhotoA11y', { name: partner })}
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
  onPress,
  label,
}: {
  name: string;
  mark: string;
  imageUrl?: string | null;
  color: string;
  ink: string;
  size: number;
  ringColor: string;
  left: number;
  front?: boolean;
  showBadge?: boolean;
  onPress?: () => void;
  label: string;
}) {
  const { t } = useTranslation();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !imageFailed;
  const disc = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: front ? 3 : 2,
        borderColor: ringColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant={size >= 64 ? 'title' : 'label'} color={ink}>
        {mark}
      </AppText>
      {showImage ? (
        <Image
          source={{ uri: imageUrl ?? undefined }}
          onError={() => setImageFailed(true)}
          accessibilityLabel={t('widgets.namePhotoA11y', { name })}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
          resizeMode="cover"
        />
      ) : null}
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
            borderWidth: 2,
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
        accessibilityLabel={t('widgets.namePhotoA11y', { name })}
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
