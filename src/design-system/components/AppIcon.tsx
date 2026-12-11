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
  | 'send';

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
  settings: [
    { kind: 'line', d: 'M4 7h2.2M9.8 7H20' },
    { kind: 'line', d: 'M4 12h9.2M16.8 12H20' },
    { kind: 'line', d: 'M4 17h5.2M12.8 17H20' },
    { kind: 'shape', d: 'M9.7 7a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0Z' },
    { kind: 'shape', d: 'M16.7 12a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0Z' },
    { kind: 'shape', d: 'M12.7 17a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0Z' },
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
