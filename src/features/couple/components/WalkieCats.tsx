import { View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { useTheme } from '../../../design-system/themes/ThemeContext';

const HEART =
  'M12 20.2c-4.8-3.2-7.6-6.3-7.6-9.6 0-2.6 2.1-4.6 4.6-4.6 1.4 0 2.4.8 3 2 .6-1.2 1.6-2 3-2 2.5 0 4.6 2 4.6 4.6 0 3.3-2.8 6.4-7.6 9.6Z';

export function WalkieCats() {
  const theme = useTheme();
  const ink = theme.mode === 'dark' ? '#2C2344' : '#5A3A84';
  const heart = theme.mode === 'dark' ? '#F0B7C8' : '#E8A4B8';

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      style={{ alignItems: 'center', height: 124 }}
    >
      <Svg width={188} height={124} viewBox="0 0 188 124">
        <Path
          d={HEART}
          fill="none"
          stroke={heart}
          strokeWidth={1.7}
          transform="translate(70 0) scale(2)"
        />
        <Cat x={38} fill={ink} />
        <Cat x={96} fill={ink} />
      </Svg>
    </View>
  );
}

function Cat({ x, fill }: { x: number; fill: string }) {
  return (
    <>
      <Ellipse
        cx={x + 22}
        cy={112}
        rx={20}
        ry={5}
        fill="rgba(70,40,110,0.18)"
      />
      <Path
        d={`M${x + 8} 108
           C${x + 6} 86 ${x + 10} 74 ${x + 18} 68
           C${x + 16} 58 ${x + 18} 50 ${x + 24} 46
           L${x + 20} 34
           L${x + 28} 44
           C${x + 32} 42 ${x + 36} 42 ${x + 40} 44
           L${x + 48} 34
           L${x + 44} 48
           C${x + 50} 54 ${x + 50} 62 ${x + 46} 68
           C${x + 56} 76 ${x + 58} 90 ${x + 54} 108
           Z`}
        fill={fill}
      />
      <Path
        d={`M${x + 50} 96
           C${x + 62} 92 ${x + 66} 80 ${x + 60} 72`}
        fill="none"
        stroke={fill}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  );
}
