import Svg, { Path } from 'react-native-svg';

import { strokeToPath } from '../model/doodle';
import type { Stroke } from '../model/types';

export function StrokeSketch({
  strokes,
  live,
  viewBox,
}: {
  strokes: Stroke[];
  live?: Stroke | null;
  viewBox?: string;
}) {
  const visible = live ? [...strokes, live] : strokes;
  return (
    <Svg width="100%" height="100%" viewBox={viewBox}>
      {visible.map(stroke => (
        <Path
          key={stroke.id}
          d={strokeToPath(stroke.points)}
          stroke={stroke.color}
          strokeWidth={stroke.width}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
