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
  | 'vault';

const PATHS: Record<IconName, string> = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-10.5Z',
  profile:
    'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5Z',
  settings:
    'M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4Zm8.2 4.8-.9.2a7.7 7.7 0 0 1-.6 1.5l.6.8a1 1 0 0 1-.1 1.3l-.8.8a1 1 0 0 1-1.3.1l-.8-.6a7.7 7.7 0 0 1-1.5.6l-.2.9a1 1 0 0 1-1 .8h-1.2a1 1 0 0 1-1-.8l-.2-.9a7.7 7.7 0 0 1-1.5-.6l-.8.6a1 1 0 0 1-1.3-.1l-.8-.8a1 1 0 0 1-.1-1.3l.6-.8a7.7 7.7 0 0 1-.6-1.5l-.9-.2a1 1 0 0 1-.8-1v-1.2a1 1 0 0 1 .8-1l.9-.2a7.7 7.7 0 0 1 .6-1.5l-.6-.8a1 1 0 0 1 .1-1.3l.8-.8a1 1 0 0 1 1.3-.1l.8.6a7.7 7.7 0 0 1 1.5-.6l.2-.9a1 1 0 0 1 1-.8h1.2a1 1 0 0 1 1 .8l.2.9a7.7 7.7 0 0 1 1.5.6l.8-.6a1 1 0 0 1 1.3.1l.8.8a1 1 0 0 1 .1 1.3l-.6.8a7.7 7.7 0 0 1 .6 1.5l.9.2a1 1 0 0 1 .8 1V12a1 1 0 0 1-.8.8Z',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17l9-10',
  today: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.6-7 10-7 10Z',
  questions: 'M5 6h14v9H8l-3 3V6Z',
  vault: 'M6 4h12a1 1 0 0 1 1 1v15l-7-3-7 3V5a1 1 0 0 1 1-1Z',
};

interface AppIconProps {
  name: IconName;
  size?: keyof typeof Dimensions.icon;
  color?: string;
}

export function AppIcon({ name, size = 'md', color }: AppIconProps) {
  const theme = useTheme();
  const dimension = Dimensions.icon[size];
  return (
    <Svg width={dimension} height={dimension} viewBox="0 0 24 24" fill="none">
      <Path
        d={PATHS[name]}
        stroke={color ?? theme.colors.text}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
