import tokens from './tokens.json';

export const COLOR_BRAND = tokens.color.brand.light;
export const COLOR_BRAND_PRESSED = tokens.color['brand-pressed'].light;
export const COLOR_ON_BRAND = tokens.color['on-brand'].light;
export const COLOR_SIDEBAR = tokens.color.sidebar.light;
export const COLOR_SIDEBAR_ACCENT = tokens.color['sidebar-accent'].light;
export const COLOR_UNREAD = tokens.color.unread.light;
export const COLOR_READ_TICK = tokens.color['read-tick'].light;
export const COLOR_TEXT_LINK = tokens.color['text-link'].light;
export const COLOR_TEXT_LINK_DARK = tokens.color['text-link'].dark;
export const COLOR_DANGER = tokens.color.danger.light;
export const COLOR_DANGER_DARK = tokens.color['danger-text'].dark;

export type SemanticColorKey = keyof typeof tokens.color;

export function semanticColor(key: SemanticColorKey, isDark: boolean): string {
  const entry = tokens.color[key];
  return isDark ? entry.dark : entry.light;
}

export function textLinkColor(isDark: boolean): string {
  return isDark ? COLOR_TEXT_LINK_DARK : COLOR_TEXT_LINK;
}