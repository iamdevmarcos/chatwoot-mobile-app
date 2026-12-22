import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { ContactPill } from '../ContactPill';

jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: () => ({}), color: () => '#374151', isDark: false }),
}));
jest.mock('@/components-next/common/avatar', () => ({ Avatar: 'Avatar' }));
jest.mock('@/components-next/common/icon', () => ({ Icon: 'Icon' }));
jest.mock('../HeaderGlass', () => ({ HEADER_GLASS_SIZE: 44, HeaderGlass: 'HeaderGlass' }));

const renderPill = (inboxName?: string) => {
  const onPress = jest.fn();
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <ContactPill name="Rhavi" imageSrc={{ uri: '' }} inboxName={inboxName} onPress={onPress} />,
    );
  });
  const texts = renderer.root.findAllByType(Text).map(node => node.props.children);
  return { renderer, onPress, texts };
};

describe('ContactPill', () => {
  it('shows the contact with the inbox below and opens the details', () => {
    const { renderer, onPress, texts } = renderPill('2. Com. CriaChat');
    expect(texts).toEqual(['Rhavi', '2. Com. CriaChat']);
    const [button] = renderer.root.findAllByProps({
      accessibilityLabel: 'Rhavi, 2. Com. CriaChat',
    });
    act(() => button.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows only the name when the inbox is unknown', () => {
    const { renderer, texts } = renderPill();
    expect(texts).toEqual(['Rhavi']);
    expect(renderer.root.findAllByProps({ accessibilityLabel: 'Rhavi' }).length).toBeGreaterThan(0);
  });
});
