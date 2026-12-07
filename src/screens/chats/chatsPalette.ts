import tokens from '@/theme/tokens.json';
import { useTailwind } from '@/theme/useTailwind';

const LIGHT = {
  canvas: tokens.color['background-list'].light,
  ink: tokens.color.text.light,
  muted: tokens.color['text-secondary'].light,
  subtle: tokens.color['text-tertiary'].light,
  preview: tokens.color['text-secondary'].light,
  hairline: tokens.color.divider.light,
  line: tokens.color.border.light,
  pressed: tokens.color.hover.light,
  mist: tokens.color.track.light,
  field: tokens.color.field.light,
  handle: 'rgba(51, 51, 51, 0.3)',
  check: tokens.color.brand.light,
  countSelected: tokens.color.hover.light,
  unreadTime: tokens.color.unread.light,
};

const DARK = {
  canvas: tokens.color['background-list'].dark,
  ink: tokens.color.text.dark,
  muted: tokens.color['text-secondary'].dark,
  subtle: tokens.color['text-tertiary'].dark,
  preview: tokens.color['text-secondary'].dark,
  hairline: tokens.color.divider.dark,
  line: tokens.color.border.dark,
  pressed: tokens.color.hover.dark,
  mist: tokens.color.track.dark,
  field: tokens.color.field.dark,
  handle: 'rgba(255, 255, 255, 0.28)',
  check: tokens.color.brand.dark,
  countSelected: tokens.color.hover.dark,
  unreadTime: tokens.color.unread.dark,
};

export type ChatsPalette = typeof LIGHT & { isDark: boolean };

export function useChatsPalette(): ChatsPalette {
  const isDark = useTailwind().isDark;
  return { ...(isDark ? DARK : LIGHT), isDark };
}