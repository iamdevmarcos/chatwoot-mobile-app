import React from 'react';
import { View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { Sheet } from '../Sheet';

jest.mock('@lodev09/react-native-true-sheet', () => ({ TrueSheet: 'TrueSheet' }));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ color: () => '#FFFFFF' }) }));

describe('Sheet', () => {
  it('lets touches through its full-screen host while closed', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(
        <Sheet>
          <View />
        </Sheet>,
      );
    });
    const host = tree.root.findAllByType(View)[0];

    expect(host.props.pointerEvents).toBe('none');
    expect(host.findAllByType('TrueSheet' as never)).toHaveLength(1);
  });
});
