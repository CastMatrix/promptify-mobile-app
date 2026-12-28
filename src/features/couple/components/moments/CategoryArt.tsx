import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import type { MomentCategory } from '../../model/moment';
import { CATEGORY_LOOK, type CategoryLook } from './momentUi';

const HEART =
  'M12 20.2c-4.8-3.2-7.6-6.3-7.6-9.6 0-2.6 2.1-4.6 4.6-4.6 1.4 0 2.4.8 3 2 .6-1.2 1.6-2 3-2 2.5 0 4.6 2 4.6 4.6 0 3.3-2.8 6.4-7.6 9.6Z';

const SCENES: Record<MomentCategory, (look: CategoryLook) => ReactNode> = {
  first: look => (
    <>
      <Circle cx="118" cy="30" r="15" fill="#FFF6E3" />
      <Path
        d="M80 96V58M80 74c-9-2-14-8-15-16 9 1 14 7 15 16ZM80 66c8-2 13-7 14-15-9 1-13 7-14 15Z"
        stroke={look.ink}
        strokeWidth="3"
        fill="#8CC08A"
        strokeLinejoin="round"
      />
      <Path d={HEART} fill={look.accent} transform="translate(56 6) scale(2)" />
      <Path
        d={HEART}
        fill="#FFFFFF"
        opacity={0.8}
        transform="translate(22 30) scale(.9)"
      />
    </>
  ),
  celebration: look => (
    <>
      <Path d="M44 66c-5 10 4 16-2 30" stroke={look.ink} strokeWidth="1.6" />
      <Path d="M116 58c6 12-4 18 2 34" stroke={look.ink} strokeWidth="1.6" />
      <Path
        d="M44 24c12 0 19 9 19 20S54 66 44 66 25 55 25 44s7-20 19-20Z"
        fill="#F0637D"
      />
      <Path
        d="M116 16c12 0 19 9 19 20s-9 22-19 22-19-11-19-22 7-20 19-20Z"
        fill="#8E54F8"
      />
      <Rect x="54" y="74" width="52" height="28" rx="6" fill="#FFFFFF" />
      <Path
        d="M54 82c6 7 11 7 17 0 6 7 12 7 18 0 6 7 11 7 17 0v-4a4 4 0 0 0-4-4H58a4 4 0 0 0-4 4Z"
        fill={look.accent}
      />
      <Path d="M80 74V60" stroke={look.ink} strokeWidth="3" />
      <Circle cx="80" cy="55" r="4" fill="#F0637D" />
    </>
  ),
  little: look => (
    <>
      <Circle cx="124" cy="28" r="14" fill="#FFD166" />
      <Path
        d="M56 56h40v26a14 14 0 0 1-14 14H70a14 14 0 0 1-14-14V56Z"
        fill="#FFFFFF"
      />
      <Path
        d="M96 62h7a8 8 0 0 1 0 17h-7"
        stroke="#FFFFFF"
        strokeWidth="5"
        fill="none"
      />
      <Path
        d="M68 46c-5-6 5-9 0-16M82 46c-5-6 5-9 0-16"
        stroke={look.accent}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d={HEART}
        fill={look.accent}
        transform="translate(62 62) scale(1.1)"
      />
      {[26, 38, 128].map(x => (
        <G key={x}>
          <Circle cx={x} cy="92" r="5" fill="#FFFFFF" />
          <Circle cx={x} cy="92" r="2" fill="#FFB627" />
        </G>
      ))}
    </>
  ),
  adventure: look => (
    <>
      <Circle cx="42" cy="30" r="13" fill="#FFD166" />
      <Path d="M10 92 52 40l26 32 20-24 52 44Z" fill={look.accent} />
      <Path d="m52 40 11 14-9 4-6-5-7 1Z" fill="#FFFFFF" />
      <Path d="m98 48 14 12-10 4-10-8Z" fill="#FFFFFF" />
      <Path
        d="M30 106c26-14 44 6 66-6s20-10 34-12"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeDasharray="6 6"
        fill="none"
      />
      <Path
        d="M130 88s-9-8-9-15a9 9 0 1 1 18 0c0 7-9 15-9 15Z"
        fill="#F0637D"
      />
      <Circle cx="130" cy="73" r="3.4" fill="#FFFFFF" />
    </>
  ),
  loveNote: look => (
    <>
      <Rect
        x="40"
        y="22"
        width="80"
        height="58"
        rx="5"
        fill="#FFFDF6"
        transform="rotate(-4 80 50)"
      />
      <Path
        d="M54 40h38M54 50h48"
        stroke={look.ground}
        strokeWidth="4"
        strokeLinecap="round"
        transform="rotate(-4 80 50)"
      />
      <Path d="M32 56h96v42a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6Z" fill="#FFFFFF" />
      <Path
        d="m32 56 48 32 48-32v42a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6Z"
        fill={look.accent}
      />
      <Path d={HEART} fill="#F0637D" transform="translate(63 68) scale(1.4)" />
    </>
  ),
  unexpected: look => (
    <>
      <Rect x="48" y="62" width="64" height="42" rx="6" fill={look.accent} />
      <Rect x="74" y="62" width="12" height="42" fill="#FFF2DC" />
      <G transform="rotate(-9 80 50)">
        <Rect x="42" y="46" width="76" height="16" rx="5" fill="#F58B63" />
        <Rect x="74" y="46" width="12" height="16" fill="#FFF2DC" />
        <Path
          d="M80 46c-18 2-24-16-12-18 8-1 12 10 12 18Zm0 0c18 2 24-16 12-18-8-1-12 10-12 18Z"
          fill="#FFF2DC"
        />
      </G>
      <Path
        d="M28 40v10M23 45h10M132 28v12M126 34h12"
        stroke={look.accent}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Path d={HEART} fill="#F0637D" transform="translate(116 44) scale(1)" />
    </>
  ),
};

/** A small illustrated scene for one kind of moment. */
export function CategoryArt({
  category,
  height,
}: {
  category: MomentCategory;
  height: number;
}) {
  const look = CATEGORY_LOOK[category];
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 160 112"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <Rect x="-200" y="-200" width="560" height="560" fill={look.sky} />
      <Path
        d="M-200 88C-60 78 20 100 80 92s140-12 280 0v260h-560Z"
        fill={look.ground}
      />
      {SCENES[category](look)}
    </Svg>
  );
}
