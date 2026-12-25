import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../../../design-system/themes/ThemeContext';

export function WalkieBackdrop() {
  const theme = useTheme();
  const dark = theme.mode === 'dark';

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 800"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="walkie-sky" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={dark ? '#2A2140' : '#F3D7EA'} />
            <Stop offset="0.45" stopColor={dark ? '#1C1830' : '#DCC4F6'} />
            <Stop offset="1" stopColor={dark ? '#16141F' : '#CDB6F4'} />
          </LinearGradient>
          <LinearGradient id="walkie-hill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={dark ? '#3A2C58' : '#C9A8F0'} />
            <Stop offset="1" stopColor={dark ? '#241C38' : '#B48BE6'} />
          </LinearGradient>
        </Defs>
        <Rect width="360" height="800" fill="url(#walkie-sky)" />
        <Path
          d="M0 690 C70 650 120 668 180 690 C240 712 300 668 360 688 L360 800 L0 800 Z"
          fill={dark ? 'rgba(90,64,140,0.45)' : 'rgba(186,146,232,0.45)'}
        />
        <Path
          d="M0 724 C80 688 140 710 200 728 C260 746 310 712 360 730 L360 800 L0 800 Z"
          fill="url(#walkie-hill)"
        />
      </Svg>
    </View>
  );
}
