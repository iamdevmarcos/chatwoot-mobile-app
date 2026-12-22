import { useIsOnSheet } from '@/components-next/common/sheet/SheetSurface';
import { useTailwind } from '@/theme/useTailwind';

const LIGHT = {
  canvas: '#FFFFFF',
  ink: '#0C0C0C',
  muted: '#5C5C5C',
  subtle: '#767676',
  preview: '#667781',
  hairline: '#E6E6E6',
  line: '#E4E4E4',
  pressed: '#F4F4F4',
  mist: '#EEEEEE',
  field: '#F2F2F7',
  handle: 'rgba(51, 51, 51, 0.3)',
  check: '#083F3A',
  countSelected: 'rgba(12, 12, 12, 0.18)',
  unreadTime: '#1F7A30',
  chip: '#34A085',
  onChip: '#FFFFFF',
};

const DARK = {
  canvas: '#111113',
  ink: '#F2F2F2',
  muted: '#ABABAB',
  subtle: '#8E8E93',
  preview: '#9AA0A6',
  hairline: 'rgba(255, 255, 255, 0.12)',
  line: 'rgba(255, 255, 255, 0.16)',
  pressed: '#1C1C1E',
  mist: '#2C2C2E',
  field: '#1C1C1E',
  handle: 'rgba(255, 255, 255, 0.28)',
  check: '#70F250',
  countSelected: 'rgba(0, 0, 0, 0.22)',
  unreadTime: '#70F250',
  chip: '#34A085',
  onChip: '#FFFFFF',
};

export type ChatsPalette = typeof LIGHT & { isDark: boolean };

const DARK_SHEET = {
  ...DARK,
  canvas: DARK.field,
  field: DARK.mist,
  line: DARK.handle,
};

function usePalette(onSheet: boolean): ChatsPalette {
  const isDark = useTailwind().isDark;
  if (!isDark) return { ...LIGHT, isDark };
  return { ...(onSheet ? DARK_SHEET : DARK), isDark };
}

export function useChatsPalette(): ChatsPalette {
  return usePalette(useIsOnSheet());
}

export function useSheetPalette(): ChatsPalette {
  return usePalette(true);
}
