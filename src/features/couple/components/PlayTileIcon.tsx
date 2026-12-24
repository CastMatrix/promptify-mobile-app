import Svg, { Circle, Path } from 'react-native-svg';

export type PlayIconName =
  | 'wheel'
  | 'badge'
  | 'walkie'
  | 'suitcase'
  | 'camera'
  | 'telepathy'
  | 'radar'
  | 'jar'
  | 'trivia'
  | 'envelope'
  | 'spark'
  | 'cat'
  | 'plane'
  | 'clock'
  | 'film'
  | 'pencil'
  | 'battery'
  | 'pulse'
  | 'note'
  | 'chat'
  | 'calendar'
  | 'weather'
  | 'pin'
  | 'burst'
  | 'book'
  | 'gift'
  | 'face'
  | 'send'
  | 'image'
  | 'vinyl'
  | 'scratch';

const GLYPHS: Record<PlayIconName, string[]> = {
  wheel: [
    'M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4Z',
    'M12 3.8V7M12 17v3.2M3.8 12H7M17 12h3.2',
    'M12 12 16.2 9.4',
  ],
  badge: [
    'M12 3.2 14.2 8l5.2.6-3.9 3.4 1.1 5.1L12 14.6 7.4 17.1l1.1-5.1L4.6 8.6 9.8 8 12 3.2Z',
  ],
  walkie: [
    'M8 3.5h8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z',
    'M9 7.2h6',
    'M10 19h4',
  ],
  suitcase: [
    'M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5',
    'M5 7.5h14a1 1 0 0 1 1 1V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5a1 1 0 0 1 1-1Z',
    'M12 7.5V20',
  ],
  camera: [
    'M4 8.2h3.1L8.6 6h6.8l1.5 2.2H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.2a1 1 0 0 1 1-1Z',
    'M12 16.2a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z',
  ],
  telepathy: [
    'M7.2 15.6a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
    'M16.8 16.8a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
    'M10.2 12.2h3.4',
  ],
  radar: [
    'M12 20.2A8.2 8.2 0 0 1 4.4 8.4',
    'M12 16.4A4.4 4.4 0 0 1 8.2 9.2',
    'M12 12 17.2 8.6',
  ],
  jar: [
    'M8.2 3.2h7.6',
    'M9.2 3.2v2.6L7.2 8v10.2a2 2 0 0 0 2 2h5.6a2 2 0 0 0 2-2V8L14.8 5.8V3.2',
    'M7.2 10.2h9.6',
  ],
  trivia: ['M9.2 9.2a2.8 2.8 0 1 1 4.4 2.3c-.8.5-1.4 1.1-1.4 2.1V14.4'],
  envelope: ['M4 6.2h16v11.6H4V6.2Z', 'M4 6.2 12 12.4l8-6.2'],
  spark: [
    'M12 3.2 13.4 8.6 18.8 10 13.4 11.4 12 16.8 10.6 11.4 5.2 10l4.4-1.4L12 3.2Z',
    'M18 15.2l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7.7-1.6Z',
  ],
  cat: [
    'M4.6 11.2 7.2 5.6l2.6 3.2h4.4l2.6-3.2 2.6 5.6',
    'M4.6 11.2c0 4.4 2.6 7.4 7.4 7.4s7.4-3 7.4-7.4',
  ],
  plane: ['M3.2 12.4 21 5.2l-6.2 13.4-2.2-5.2-6.4-1'],
  clock: [
    'M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4Z',
    'M12 7.4V12l3 2',
  ],
  film: [
    'M4.2 6.2h15.6v11.6H4.2V6.2Z',
    'M4.2 10h15.6M4.2 14h15.6',
    'M8.4 6.2v11.6M15.6 6.2v11.6',
  ],
  pencil: ['M4 20.2 5.4 15.4 16.2 4.6a1.8 1.8 0 0 1 2.5 2.5L7.9 17.9 4 20.2Z'],
  battery: [
    'M5.2 7.4h11.2a2 2 0 0 1 2 2v5.2a2 2 0 0 1-2 2H5.2a2 2 0 0 1-2-2V9.4a2 2 0 0 1 2-2Z',
    'M18.4 10h1.4v4h-1.4',
    'M8 10.2v3.6',
  ],
  pulse: ['M3 12.2h3.6l2.2-4.2 3.4 8.2 2.2-4h6.6'],
  note: [
    'M9.2 17.6V6.4l9.2-2v11.2',
    'M9.2 17.6a2.2 2.2 0 1 1-2.2-2.2',
    'M18.4 15.6a2.2 2.2 0 1 1-2.2-2.2',
  ],
  chat: [
    'M5.2 5.4h8.6a1.8 1.8 0 0 1 1.8 1.8v3.2a1.8 1.8 0 0 1-1.8 1.8H10l-1.4 1.4V12.2H5.2a1.8 1.8 0 0 1-1.8-1.8V7.2a1.8 1.8 0 0 1 1.8-1.8Z',
    'M10.2 12.8h6.8a1.6 1.6 0 0 1 1.6 1.6v2.6a1.6 1.6 0 0 1-1.6 1.6h-3.2l-1.2 1.2v-1.2H10.2a1.6 1.6 0 0 1-1.6-1.6v-2.6a1.6 1.6 0 0 1 1.6-1.6Z',
  ],
  calendar: ['M5 5.2h14V20H5V5.2Z', 'M5 9.2h14', 'M8.2 3.4v3.6M15.8 3.4v3.6'],
  weather: [
    'M12 5.2v1.6M12 17.2v1.6M6.2 12H4.6M19.4 12h-1.6',
    'M7.4 7.4l1.1 1.1M15.5 15.5l1.1 1.1M16.6 7.4l-1.1 1.1',
    'M8.4 16.6h7.4a2.6 2.6 0 0 0 .3-5.2 3.4 3.4 0 0 0-6.4-1A2.6 2.6 0 0 0 8.4 16.6Z',
  ],
  pin: [
    'M12 21s5.6-4.8 5.6-9.2a5.6 5.6 0 1 0-11.2 0C6.4 16.2 12 21 12 21Z',
    'M12 12.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z',
  ],
  burst: [
    'M12 3.4 13.6 8.4 18.6 10 13.6 11.6 12 16.6 10.4 11.6 5.4 10l4-1.6L12 3.4Z',
    'M18.2 16.2l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z',
  ],
  book: [
    'M5.2 5.4A2.2 2.2 0 0 1 7.4 3.2H19v15.2H7.4a2.2 2.2 0 0 0-2.2 2.2V5.4Z',
    'M5.2 18.4a2.2 2.2 0 0 1 2.2-2.2H19',
  ],
  gift: [
    'M4.2 11.2h15.6V20H4.2v-8.8Z',
    'M3.2 7.4h17.6v3.8H3.2V7.4Z',
    'M12 7.4V20',
    'M12 7.4c-1.4-2.6-3.8-2.6-3.8-.8 0 1.8 2.2.8 3.8.8Z',
    'M12 7.4c1.4-2.6 3.8-2.6 3.8-.8 0 1.8-2.2.8-3.8.8Z',
  ],
  face: [
    'M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4Z',
    'M8.6 14.4a4.4 4.4 0 0 0 6.8 0',
  ],
  send: ['M3.2 12.4 21 5.2l-6.2 13.4-2.2-5.2-6.4-1'],
  image: [
    'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5Z',
    'M7.5 16.5 11 12l2.2 2.7 1.8-2.2 2.5 3',
    'M15.4 8.4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Z',
  ],
  vinyl: [
    'M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4Z',
    'M12 17.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z',
    'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  ],
  scratch: [
    'M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4Z',
    'M8.2 15.4 14.6 9.2',
    'M10.6 17.2 17 11',
  ],
};

const COLORS: Record<PlayIconName, string> = {
  wheel: '#FF6B6B',
  badge: '#E8A317',
  walkie: '#5B8DEF',
  suitcase: '#C4845A',
  camera: '#8E54F8',
  telepathy: '#A78BFA',
  radar: '#FF6B6B',
  jar: '#C47B4A',
  trivia: '#8E54F8',
  envelope: '#E07A7A',
  spark: '#E8A317',
  cat: '#E07A5F',
  plane: '#3D9AD1',
  clock: '#E09B2D',
  film: '#8E54F8',
  pencil: '#E07A5F',
  battery: '#3DAA7A',
  pulse: '#FF6B6B',
  note: '#A78BFA',
  chat: '#8E54F8',
  calendar: '#E07A5F',
  weather: '#3D9AD1',
  pin: '#FF6B6B',
  burst: '#E8A317',
  book: '#C47B4A',
  gift: '#FF6B6B',
  face: '#E8A317',
  send: '#FFFFFF',
  image: '#8E54F8',
  vinyl: '#E14E6B',
  scratch: '#E8A317',
};

const DOTS: Partial<Record<PlayIconName, { cx: number; cy: number }[]>> = {
  walkie: [{ cx: 12, cy: 15.2 }],
  cat: [
    { cx: 9.2, cy: 13.4 },
    { cx: 14.8, cy: 13.4 },
  ],
  trivia: [{ cx: 12, cy: 17.6 }],
  face: [
    { cx: 9, cy: 10 },
    { cx: 15, cy: 10 },
  ],
};

export function PlayTileIcon({
  name,
  size = 28,
  color: colorOverride,
}: {
  name: PlayIconName;
  size?: number;
  color?: string;
}) {
  const color = colorOverride ?? COLORS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {GLYPHS[name].map(d => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {DOTS[name]?.map(dot => (
        <Circle
          key={`${dot.cx}-${dot.cy}`}
          cx={dot.cx}
          cy={dot.cy}
          r={1.1}
          fill={color}
        />
      ))}
    </Svg>
  );
}
