import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import type { WishCategory } from '../../model/wishlist';

/** Soft illustrated SVG scenes for each dream category, used on cards and headers. */
export function DreamCategoryArt({
  category,
  height = 110,
}: {
  category: WishCategory;
  height?: number;
}) {
  return (
    <View style={{ width: '100%', height, overflow: 'hidden' }}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 220 120"
        preserveAspectRatio="xMidYMid slice"
      >
        <Scene category={category} />
      </Svg>
    </View>
  );
}

function Scene({ category }: { category: WishCategory }) {
  switch (category) {
    case 'places':
      return (
        <>
          <Defs>
            <LinearGradient id="dreamPlacesSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#D7F2E3" />
              <Stop offset="1" stopColor="#F5FCEB" />
            </LinearGradient>
          </Defs>
          <Rect width="220" height="120" fill="url(#dreamPlacesSky)" />
          <Circle cx="174" cy="30" r="18" fill="#FFE6A8" />
          <Path
            d="M0 90 Q60 44 128 84 T220 76 L220 120 L0 120 Z"
            fill="#9ED7B5"
          />
          <Path
            d="M0 104 Q76 74 152 100 T220 92 L220 120 L0 120 Z"
            fill="#6BB68B"
          />
          {/* Little map pin with heart */}
          <Path
            d="M110 78 C110 78 92 60 92 47 C92 37 100 29 110 29 C120 29 128 37 128 47 C128 60 110 78 110 78 Z"
            fill="#E85A7C"
          />
          <Circle cx="110" cy="47" r="7" fill="#FFF7F9" />
        </>
      );
    case 'experiences':
      return (
        <>
          <Defs>
            <LinearGradient id="dreamExpSky" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFE1C4" />
              <Stop offset="1" stopColor="#FFD2E2" />
            </LinearGradient>
          </Defs>
          <Rect width="220" height="120" fill="url(#dreamExpSky)" />
          <Circle cx="46" cy="34" r="4" fill="#FFFFFF" opacity={0.9} />
          <Circle cx="178" cy="28" r="5" fill="#FFFFFF" opacity={0.9} />
          <Circle cx="158" cy="52" r="3" fill="#FFF5C4" />
          {/* Glowing paper lantern */}
          <Rect x="94" y="34" width="32" height="44" rx="14" fill="#FF9254" />
          <Rect x="100" y="42" width="20" height="28" rx="9" fill="#FFE699" />
          <Rect x="102" y="78" width="16" height="5" rx="2" fill="#B85328" />
          <Path d="M0 98 Q110 82 220 98 L220 120 L0 120 Z" fill="#F2B199" />
        </>
      );
    case 'things':
      return (
        <>
          <Defs>
            <LinearGradient id="dreamThingsSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FDE2EA" />
              <Stop offset="1" stopColor="#FFF4F7" />
            </LinearGradient>
          </Defs>
          <Rect width="220" height="120" fill="url(#dreamThingsSky)" />
          <Circle cx="54" cy="38" r="5" fill="#FFBD59" />
          <Circle cx="172" cy="40" r="4" fill="#E86A8D" />
          {/* Keepsake gift box */}
          <Rect x="80" y="54" width="60" height="44" rx="8" fill="#F38AA8" />
          <Rect x="75" y="44" width="70" height="14" rx="5" fill="#E5688C" />
          <Rect x="105" y="44" width="10" height="54" fill="#FFE394" />
          <Circle cx="101" cy="38" r="8" fill="#FFE394" />
          <Circle cx="119" cy="38" r="8" fill="#FFE394" />
          <Path d="M0 102 Q110 92 220 102 L220 120 L0 120 Z" fill="#F7C7D5" />
        </>
      );
    case 'future':
      return (
        <>
          <Defs>
            <LinearGradient id="dreamFutureSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#DFD8FB" />
              <Stop offset="1" stopColor="#F4EFFF" />
            </LinearGradient>
          </Defs>
          <Rect width="220" height="120" fill="url(#dreamFutureSky)" />
          <Circle cx="166" cy="32" r="14" fill="#FFF2B2" />
          <Circle cx="172" cy="28" r="12" fill="#E4DEFC" />
          <Circle cx="46" cy="32" r="3" fill="#FFFFFF" />
          <Circle cx="68" cy="22" r="2.5" fill="#FFFFFF" />
          {/* Cozy little home */}
          <Path d="M78 66 L110 38 L142 66 Z" fill="#8C6DE8" />
          <Rect x="86" y="64" width="48" height="36" rx="4" fill="#FFFFFF" />
          <Rect x="103" y="76" width="14" height="24" rx="3" fill="#F08AA8" />
          <Circle cx="95" cy="76" r="4" fill="#FFE599" />
          <Circle cx="125" cy="76" r="4" fill="#FFE599" />
          <Path d="M0 100 Q110 90 220 100 L220 120 L0 120 Z" fill="#C2B5F5" />
        </>
      );
  }
}
