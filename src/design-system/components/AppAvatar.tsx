import { useState } from 'react';
import { Image, View } from 'react-native';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

type AvatarSize = keyof typeof Dimensions.avatar;

interface AppAvatarProps {
  name: string;
  uri?: string;
  size?: AvatarSize;
}

export function AppAvatar({ name, uri, size = 'md' }: AppAvatarProps) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const dimension = Dimensions.avatar[size];
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  const showImage = Boolean(uri) && !failed;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      style={{
        width: dimension,
        height: dimension,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {showImage ? (
        <Image
          source={{ uri }}
          style={{ width: dimension, height: dimension }}
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <AppText variant="title">{initial}</AppText>
      )}
    </View>
  );
}
