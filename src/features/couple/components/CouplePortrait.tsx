import { Pressable, View } from 'react-native';

import { AppText } from '../../../design-system/components';
import type { PortraitId } from '../model/types';

export const PORTRAIT_LOOKS: {
  id: PortraitId;
  color: string;
  ink: string;
}[] = [
  { id: 'coral', color: '#FF6B6B', ink: '#FFF8F2' },
  { id: 'lavender', color: '#A78BFA', ink: '#2C2420' },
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

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

interface CouplePortraitProps {
  you: string;
  partner: string;
  yourPortrait: PortraitId;
  partnerPortrait: PortraitId;
  size?: number;
  ringColor: string;
  onEditOwn?: () => void;
  onPartnerPress?: () => void;
}

export function CouplePortrait({
  you,
  partner,
  yourPortrait,
  partnerPortrait,
  size = 72,
  ringColor,
  onEditOwn,
  onPartnerPress,
}: CouplePortraitProps) {
  const overlap = Math.round(size * 0.22);
  const width = size * 2 - overlap;
  const yours = lookFor(yourPortrait);
  const theirs = lookFor(partnerPortrait);

  return (
    <View style={{ width, height: size }}>
      <Circle
        name={you}
        mark={initial(you)}
        color={yours.color}
        ink={yours.ink}
        size={size}
        ringColor={ringColor}
        left={0}
        front
        onPress={onEditOwn}
        label={onEditOwn ? `Your photo. Tap to change` : `${you}'s photo`}
      />
      <Circle
        name={partner}
        mark={initial(partner)}
        color={theirs.color}
        ink={theirs.ink}
        size={size}
        ringColor={ringColor}
        left={size - overlap}
        onPress={onPartnerPress}
        label={`${partner}'s photo`}
      />
    </View>
  );
}

function Circle({
  name,
  mark,
  color,
  ink,
  size,
  ringColor,
  left,
  front,
  onPress,
  label,
}: {
  name: string;
  mark: string;
  color: string;
  ink: string;
  size: number;
  ringColor: string;
  left: number;
  front?: boolean;
  onPress?: () => void;
  label: string;
}) {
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
      {front && onPress ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: 22,
            height: 22,
            borderRadius: 11,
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
        accessibilityLabel={`${name}'s photo`}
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
