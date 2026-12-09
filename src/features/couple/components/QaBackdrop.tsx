import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '../../../design-system/themes/ThemeContext';

const HEART =
  'M12 20.2c-4.8-3.2-7.6-6.3-7.6-9.6 0-2.6 2.1-4.6 4.6-4.6 1.4 0 2.4.8 3 2 .6-1.2 1.6-2 3-2 2.5 0 4.6 2 4.6 4.6 0 3.3-2.8 6.4-7.6 9.6Z';

export function QaBackdrop() {
  const theme = useTheme();
  const dark = theme.mode === 'dark';
  const coral = dark ? 'rgba(255,107,107,0.2)' : 'rgba(255,107,107,0.16)';
  const butter = dark ? 'rgba(255,209,102,0.14)' : 'rgba(255,209,102,0.28)';
  const lavender = dark ? 'rgba(167,139,250,0.28)' : 'rgba(167,139,250,0.32)';

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 360 800">
        <Circle cx="20" cy="90" r="110" fill={butter} />
        <Path d={HEART} fill={coral} transform="translate(8 36) scale(4.2)" />
        <Path
          d={HEART}
          fill={lavender}
          transform="translate(12 280) scale(2.4)"
        />
        <Circle
          cx="78"
          cy="690"
          r="42"
          stroke={lavender}
          strokeWidth="7"
          fill="none"
        />
        <Circle
          cx="118"
          cy="690"
          r="42"
          stroke={coral}
          strokeWidth="7"
          fill="none"
        />
        <Path d={HEART} fill={coral} transform="translate(16 520) scale(2)" />
      </Svg>
    </View>
  );
}
