import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';

import { FONT, PLATFORM_FONT_FAMILIES, PLATFORM_LETTER_SPACING } from './fontPreset';

const weightNumber = (weight: TextStyle['fontWeight'] | undefined): number => {
  if (weight == null || weight === 'normal') return 400;
  if (weight === 'bold') return 700;
  const numeric = typeof weight === 'number' ? weight : Number(weight);
  return Number.isFinite(numeric) ? numeric : 400;
};

const familyForWeight = (weight: TextStyle['fontWeight'] | undefined): string => {
  const numeric = weightNumber(weight);
  if (numeric >= 600) return FONT.title;
  if (numeric >= 500) return FONT.medium;
  return FONT.regular;
};

const isPlainStyle = (style: unknown): boolean => {
  if (style == null || typeof style !== 'object') return true;
  if (Array.isArray(style)) return style.every(item => isPlainStyle(item));
  return !('viewDescriptors' in style);
};

/**
 * Applies the platform fonts to one text style.
 * Text with no face becomes Instrument Sans, or Bricolage when it is bold.
 * Nested text keeps the face it inherits, unless it sets a weight or the system face:
 * that weight picks the matching file, and fontWeight is dropped so iOS does not
 * swap the custom face for the system font.
 */
const TITLE_FACES: ReadonlySet<string> = new Set([FONT.title, FONT.titleSoft]);

const letterSpacingFor = (family: string): number =>
  TITLE_FACES.has(family) ? PLATFORM_LETTER_SPACING : 0;

const withTracking = (style: TextStyle, family: string): TextStyle => ({
  ...style,
  letterSpacing: letterSpacingFor(family),
});

export const platformFontStyle = (
  style: StyleProp<TextStyle> | undefined,
  hasTextAncestor: boolean,
): StyleProp<TextStyle> | undefined => {
  if (!isPlainStyle(style)) {
    const tracking = { letterSpacing: 0 };
    if (hasTextAncestor) return [style, tracking];
    return [{ fontFamily: FONT.regular }, style, tracking];
  }

  const flat = StyleSheet.flatten(style) ?? undefined;
  const family = flat?.fontFamily == null ? undefined : String(flat.fontFamily);
  const platformFace = family != null && PLATFORM_FONT_FAMILIES.has(family);
  const foreignFace = family != null && family !== 'System' && !platformFace;
  if (foreignFace) return style;

  if (platformFace && family != null) {
    if (flat?.fontWeight == null) return withTracking(flat ?? {}, family);
    const { fontWeight: _fontWeight, ...rest } = flat ?? {};
    return withTracking(rest, family);
  }

  if (hasTextAncestor && flat?.fontWeight == null && family !== 'System') {
    if (flat?.letterSpacing == null) return style;
    return { ...flat, letterSpacing: 0 };
  }

  if (hasTextAncestor) {
    const { fontWeight, fontFamily: _fontFamily, ...rest } = flat ?? {};
    const nextFamily = familyForWeight(fontWeight);
    return withTracking({ ...rest, fontFamily: nextFamily }, nextFamily);
  }

  const { fontWeight, ...rest } = flat ?? {};
  const nextFamily = familyForWeight(fontWeight);
  return withTracking({ ...rest, fontFamily: nextFamily }, nextFamily);
};
