export type SkeletonTone = {
  base: string;
  highlight: string;
  line: string;
};

const LIGHT_MIST = '#EEEEEE';
const LIGHT_HAIRLINE = '#E4E4E4';
const LIGHT_CANVAS = '#FFFFFF';
const DARK_RAISED = '#161616';
const DARK_OVERLAY = '#1F1F1F';
const DARK_CHAT_BASE = '#1C1C1E';
const DARK_CHAT_HIGHLIGHT = '#3A3A3C';
const DARK_LINE = 'rgba(255, 255, 255, 0.12)';

export type SkeletonSurface = 'canvas' | 'chat';

export const skeletonTone = (
  isDark: boolean,
  surface: SkeletonSurface = 'canvas',
): SkeletonTone => {
  if (surface === 'chat') {
    if (isDark) {
      return { base: DARK_CHAT_BASE, highlight: DARK_CHAT_HIGHLIGHT, line: DARK_LINE };
    }
    return { base: LIGHT_CANVAS, highlight: LIGHT_HAIRLINE, line: LIGHT_HAIRLINE };
  }
  if (isDark) {
    return { base: DARK_RAISED, highlight: DARK_OVERLAY, line: DARK_LINE };
  }
  return { base: LIGHT_MIST, highlight: LIGHT_HAIRLINE, line: LIGHT_HAIRLINE };
};
