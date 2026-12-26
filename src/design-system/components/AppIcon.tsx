import Svg, { Path } from 'react-native-svg';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';

export type IconName =
  | 'home'
  | 'profile'
  | 'settings'
  | 'close'
  | 'check'
  | 'today'
  | 'questions'
  | 'vault'
  | 'play'
  | 'mixtape'
  | 'chat'
  | 'send'
  | 'plus'
  | 'mic'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronUp'
  | 'chevronDown'
  | 'flash'
  | 'flip'
  | 'globe'
  | 'sun'
  | 'moon'
  | 'pin'
  | 'palette'
  | 'layers'
  | 'logout'
  | 'unlink'
  | 'trash'
  | 'mail'
  | 'calendar'
  | 'cake'
  | 'spark'
  | 'lock';

type IconPart = {
  d: string;
  kind: 'shape' | 'line';
  evenodd?: boolean;
};

const GLYPHS: Record<IconName, IconPart[]> = {
  home: [
    {
      kind: 'shape',
      d: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-10.5Z',
    },
  ],
  profile: [
    {
      kind: 'shape',
      d: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5Z',
    },
  ],
  close: [{ kind: 'line', d: 'M6 6l12 12M18 6 6 18' }],
  check: [{ kind: 'line', d: 'M5 12.5 10 17l9-10' }],
  today: [
    {
      kind: 'shape',
      d: 'M12 20.2c-4.8-3.2-7.6-6.3-7.6-9.6 0-2.6 2.1-4.6 4.6-4.6 1.4 0 2.4.8 3 2 .6-1.2 1.6-2 3-2 2.5 0 4.6 2 4.6 4.6 0 3.3-2.8 6.4-7.6 9.6Z',
    },
  ],
  questions: [
    {
      kind: 'shape',
      d: 'M13 3.2h6.2a1.8 1.8 0 0 1 1.8 1.8v3.4a1.8 1.8 0 0 1-1.8 1.8H16l-1.2 1.3V10.2H13a1.8 1.8 0 0 1-1.8-1.8V5a1.8 1.8 0 0 1 1.8-1.8Z',
    },
    {
      kind: 'shape',
      d: 'M3.2 10.2h8.4a1.8 1.8 0 0 1 1.8 1.8v3.6a1.8 1.8 0 0 1-1.8 1.8H7.4L5.8 19.4v-2H3.2a1.8 1.8 0 0 1-1.8-1.8v-3.6a1.8 1.8 0 0 1 1.8-1.8Z',
    },
  ],
  vault: [
    {
      kind: 'shape',
      evenodd: true,
      d: 'M5.2 3.6h13.6a1.8 1.8 0 0 1 1.8 1.8v13.2a1.8 1.8 0 0 1-1.8 1.8H5.2a1.8 1.8 0 0 1-1.8-1.8V5.4a1.8 1.8 0 0 1 1.8-1.8Zm5.4 0h2.8v6.2l-1.4-1.1-1.4 1.1V3.6Z',
    },
  ],
  play: [
    {
      kind: 'shape',
      evenodd: true,
      d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10.2 8.5v7l5.4-3.5-5.4-3.5Z',
    },
  ],
  mixtape: [
    {
      kind: 'shape',
      evenodd: true,
      d: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm0-5.2a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Zm0-2.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Z',
    },
  ],
  chat: [
    {
      kind: 'shape',
      d: 'M5 4h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 15h-8.2l-4.6 4.2a.8.8 0 0 1-1.3-.6V15H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 4Z',
    },
  ],
  send: [
    {
      kind: 'shape',
      d: 'M3.6 11.6 19.8 3.8a.7.7 0 0 1 .9.9L15 20.2a.7.7 0 0 1-1.3-.1l-2-6a.7.7 0 0 0-.4-.4l-6-2a.7.7 0 0 1-.1-1.3Z',
    },
    { kind: 'line', d: 'M11.6 13.2 20 4.2' },
  ],
  plus: [{ kind: 'line', d: 'M12 5v14M5 12h14' }],
  mic: [
    { kind: 'line', d: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z' },
    { kind: 'line', d: 'M19 10v2a7 7 0 0 1-14 0v-2' },
    { kind: 'line', d: 'M12 19v4M8 23h8' },
  ],
  settings: [
    { kind: 'line', d: 'M4 7h2.2M9.8 7H20' },
    { kind: 'line', d: 'M4 12h9.2M16.8 12H20' },
    { kind: 'line', d: 'M4 17h5.2M12.8 17H20' },
    { kind: 'shape', d: 'M9.7 7a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0Z' },
    { kind: 'shape', d: 'M16.7 12a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0Z' },
    { kind: 'shape', d: 'M12.7 17a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0Z' },
  ],
  chevronRight: [{ kind: 'line', d: 'M9.5 5.5 15.5 12l-6 6.5' }],
  chevronLeft: [{ kind: 'line', d: 'M14.5 5.5 8.5 12l6 6.5' }],
  chevronUp: [{ kind: 'line', d: 'M5.5 14.5 12 8l6.5 6.5' }],
  chevronDown: [{ kind: 'line', d: 'M5.5 9.5 12 16l6.5-6.5' }],
  flash: [{ kind: 'shape', d: 'M13 2.5 4.8 13.8h5.4L9 21.5l8.2-11.3h-5.4Z' }],
  flip: [
    { kind: 'line', d: 'M20.5 15a9 9 0 1 1-2.1-9.4L23 10' },
    { kind: 'line', d: 'M23 4v6h-6' },
  ],
  globe: [
    { kind: 'line', d: 'M12 3.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 1 0 0-17.6Z' },
    {
      kind: 'line',
      d: 'M12 3.2c2.4 2.5 3.8 5.6 3.8 8.8s-1.4 6.3-3.8 8.8c-2.4-2.5-3.8-5.6-3.8-8.8s1.4-6.3 3.8-8.8Z',
    },
    { kind: 'line', d: 'M3.6 9h16.8M3.6 15h16.8' },
  ],
  sun: [
    { kind: 'line', d: 'M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 1 0 0-9.4Z' },
    {
      kind: 'line',
      d: 'M12 2.9v2.5M12 18.6v2.5M2.9 12h2.5M18.6 12h2.5M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8',
    },
  ],
  moon: [
    {
      kind: 'line',
      d: 'M20.2 13.6A8.3 8.3 0 1 1 10.4 3.8a6.8 6.8 0 0 0 9.8 9.8Z',
    },
  ],
  pin: [
    {
      kind: 'line',
      d: 'M12 21s-6.8-5.9-6.8-10.7a6.8 6.8 0 1 1 13.6 0C18.8 15.1 12 21 12 21Z',
    },
    { kind: 'line', d: 'M12 12.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 1 0 0 4.6Z' },
  ],
  palette: [
    {
      kind: 'line',
      d: 'M12 3.5c5 0 8.5 3.4 8.5 7.6 0 3.1-2.3 5.3-5.3 5.3h-1.6c-.9 0-1.5.7-1.4 1.6.1 1-.7 2.5-2.2 2.5-3.8 0-6.5-3.9-6.5-8.3C3.5 7.8 7.1 3.5 12 3.5Z',
    },
    {
      kind: 'line',
      d: 'M7.7 10.3a1 1 0 1 0 0-2 1 1 0 1 0 0 2ZM12 7.9a1 1 0 1 0 0-2 1 1 0 1 0 0 2ZM16.2 10.3a1 1 0 1 0 0-2 1 1 0 1 0 0 2Z',
    },
  ],
  layers: [
    { kind: 'line', d: 'M12 3.2 3.4 8l8.6 4.8L20.6 8 12 3.2Z' },
    { kind: 'line', d: 'M3.9 12.7 12 17.3l8.1-4.6M3.9 16.9 12 21.5l8.1-4.6' },
  ],
  logout: [
    {
      kind: 'line',
      d: 'M13.5 4H19a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20h-5.5',
    },
    { kind: 'line', d: 'M3.5 12h11M11 8.5l3.5 3.5L11 15.5' },
  ],
  unlink: [
    { kind: 'line', d: 'M18.8 13.6 20.9 11.5a4.6 4.6 0 1 0-6.5-6.5l-1.9 1.9' },
    { kind: 'line', d: 'M5.2 10.4 3.1 12.5a4.6 4.6 0 1 0 6.5 6.5l1.9-1.9' },
    { kind: 'line', d: 'M4 4l16 16' },
  ],
  trash: [
    { kind: 'line', d: 'M4.5 7h15' },
    {
      kind: 'line',
      d: 'M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7',
    },
    {
      kind: 'line',
      d: 'M6.4 7.2 7.3 19a1.4 1.4 0 0 0 1.4 1.3h6.6a1.4 1.4 0 0 0 1.4-1.3l.9-11.8',
    },
    { kind: 'line', d: 'M10 11v6M14 11v6' },
  ],
  mail: [
    {
      kind: 'line',
      d: 'M4.2 6.4h15.6A1.6 1.6 0 0 1 21.4 8v8a1.6 1.6 0 0 1-1.6 1.6H4.2A1.6 1.6 0 0 1 2.6 16V8a1.6 1.6 0 0 1 1.6-1.6Z',
    },
    { kind: 'line', d: 'M3.2 7.4 12 13.2l8.8-5.8' },
  ],
  calendar: [
    {
      kind: 'line',
      d: 'M5.2 5.4h13.6A1.6 1.6 0 0 1 20.4 7v12a1.6 1.6 0 0 1-1.6 1.6H5.2A1.6 1.6 0 0 1 3.6 19V7a1.6 1.6 0 0 1 1.6-1.6Z',
    },
    { kind: 'line', d: 'M8 3.6v3.2M16 3.6v3.2M3.6 9.4h16.8' },
  ],
  cake: [
    { kind: 'line', d: 'M5 20.2h14' },
    { kind: 'line', d: 'M6.2 20.2V12.4h11.6v7.8' },
    { kind: 'line', d: 'M6.2 15.2c1.4 1 2.6 1 4 0s2.6-1 4 0 2.6 1 3.6 0' },
    { kind: 'line', d: 'M12 12.4V8.6' },
    { kind: 'line', d: 'M12 6.2c.8.8.8 1.6 0 2.4-.8-.8-.8-1.6 0-2.4Z' },
  ],
  spark: [
    {
      kind: 'line',
      d: 'M12 3.4 13.4 9 19 10.4 13.4 11.8 12 17.4 10.6 11.8 5 10.4 10.6 9 12 3.4Z',
    },
    {
      kind: 'line',
      d: 'M18.4 15.2 19 17.2 21 17.8 19 18.4 18.4 20.4 17.8 18.4 15.8 17.8 17.8 17.2 18.4 15.2Z',
    },
  ],
  lock: [
    {
      kind: 'line',
      d: 'M7.2 10.4h9.6A1.6 1.6 0 0 1 18.4 12v7.2a1.6 1.6 0 0 1-1.6 1.6H7.2a1.6 1.6 0 0 1-1.6-1.6V12a1.6 1.6 0 0 1 1.6-1.6Z',
    },
    { kind: 'line', d: 'M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4' },
  ],
};

interface AppIconProps {
  name: IconName;
  size?: keyof typeof Dimensions.icon;
  color?: string;
  filled?: boolean;
}

export function AppIcon({
  name,
  size = 'md',
  color,
  filled = false,
}: AppIconProps) {
  const theme = useTheme();
  const dimension = Dimensions.icon[size];
  const ink = color ?? theme.colors.text;
  return (
    <Svg width={dimension} height={dimension} viewBox="0 0 24 24" fill="none">
      {GLYPHS[name].map(part => {
        const solid = filled && part.kind === 'shape';
        return (
          <Path
            key={part.d}
            d={part.d}
            fill={solid ? ink : 'none'}
            fillRule={part.evenodd ? 'evenodd' : 'nonzero'}
            stroke={solid ? 'none' : ink}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </Svg>
  );
}
