import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { theme } from '../theme';

const p = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 1.5 } as const;

const PATHS = {
  droplet: <Path {...p} d="M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0c0-4.3 6-10.5 6-10.5z" />,
  wave: <><Circle {...p} cx="12" cy="12" r="8.5" /><Path {...p} d="M8 9.5h8M7 12h10M8 14.5h8" /></>,
  tile: <><Rect {...p} x="4" y="4" width="16" height="16" /><Path {...p} d="M12 4v16M4 12h16" /></>,
  window: <><Rect {...p} x="3.5" y="4.5" width="17" height="15" /><Path {...p} d="M12 4.5v15M9.5 11v2.5M14.5 11v2.5" /></>,
  plug: <><Path {...p} d="M9 3v4M15 3v4M7 7h10v3.5a5 5 0 0 1-10 0zM12 15.5V21" /></>,
  door: <><Path {...p} d="M6.5 21V3.5h11V21M4 21h16M14.5 11.5v1.5" /></>,
  roller: <><Rect {...p} x="4" y="4" width="13" height="5" /><Path {...p} d="M17 6.5h3v5h-8.5V14M10 14h3v6.5h-3z" /></>,
  more: <><Path {...p} d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={2.4} /></>,
  back: <Path {...p} d="M14.5 5l-7 7 7 7" />,
  close: <Path {...p} d="M7 7l10 10M17 7L7 17" />,
  plus: <Path {...p} d="M12 5.5v13M5.5 12h13" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, color = theme.colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" stroke={color} aria-hidden>{PATHS[name]}</Svg>;
}
