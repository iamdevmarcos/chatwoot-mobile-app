import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { SheetSurfaceContext } from '@/components-next/common/sheet/SheetSurface';

import { type ChatsPalette, useChatsPalette } from '../chatsPalette';

const SHEET_DARK = '#1C1C1E';
let mockDark = false;

jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ isDark: mockDark }) }));

const readPalette = (onSheet: boolean) => {
  let palette!: ChatsPalette;
  const Probe = () => {
    palette = useChatsPalette();
    return null;
  };
  act(() => {
    TestRenderer.create(
      <SheetSurfaceContext.Provider value={onSheet}>
        <Probe />
      </SheetSurfaceContext.Provider>,
    );
  });
  return palette;
};

describe('useChatsPalette', () => {
  it('keeps fields visible on a dark sheet', () => {
    mockDark = true;
    expect(readPalette(true).canvas).toBe(SHEET_DARK);
    expect(readPalette(true).field).not.toBe(SHEET_DARK);
    expect(readPalette(false).field).toBe(SHEET_DARK);
  });

  it('does not change the light palette on a sheet', () => {
    mockDark = false;
    expect(readPalette(true)).toEqual(readPalette(false));
  });
});
