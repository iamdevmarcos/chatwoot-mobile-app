import {
  conversationSkeletonRow,
  MESSAGE_SKELETON_BARS,
  skeletonBandOffset,
  shouldShowConversationSkeleton,
  shouldShowMessageSkeleton,
  threadReadyFromStoredCount,
} from '../skeletonLayout';
import { skeletonTone } from '../skeletonTone';

const BAR_WIDTH = 200;

describe('skeletonTone', () => {
  it('uses mist and hairline on a light surface', () => {
    expect(skeletonTone(false)).toEqual({
      base: '#EEEEEE',
      highlight: '#E4E4E4',
      line: '#E4E4E4',
    });
  });

  it('uses the dark raised and overlay surfaces when the theme is dark', () => {
    const tone = skeletonTone(true);

    expect(tone.base).toBe('#161616');
    expect(tone.highlight).toBe('#1F1F1F');
    expect(tone.base).not.toBe(tone.highlight);
  });

  it('uses white bubbles on the chat paper so the bars stay visible', () => {
    const light = skeletonTone(false, 'chat');
    const dark = skeletonTone(true, 'chat');

    expect(light.base).toBe('#FFFFFF');
    expect(light.highlight).not.toBe(light.base);
    expect(dark.base).not.toBe('#000000');
    expect(dark.highlight).not.toBe(dark.base);
  });
});

describe('skeletonBandOffset', () => {
  it('sweeps the highlight from off the left edge to the far side of the block', () => {
    const start = skeletonBandOffset(0, BAR_WIDTH, false);
    const end = skeletonBandOffset(1, BAR_WIDTH, false);

    expect(start).toBeLessThan(0);
    expect(end).toBe(BAR_WIDTH);
  });

  it('stays still when motion is reduced, the width is unknown, or progress is out of range', () => {
    expect(skeletonBandOffset(0.4, BAR_WIDTH, true)).toBe(0);
    expect(skeletonBandOffset(0.4, 0, false)).toBe(0);
    expect(skeletonBandOffset(-2, BAR_WIDTH, false)).toBe(skeletonBandOffset(0, BAR_WIDTH, false));
    expect(skeletonBandOffset(4, BAR_WIDTH, false)).toBe(BAR_WIDTH);
  });
});

describe('shouldShowMessageSkeleton', () => {
  it('stays up while the thread page is still loading, including a list preview of one message', () => {
    expect(threadReadyFromStoredCount(0)).toBe(false);
    expect(threadReadyFromStoredCount(1)).toBe(false);
    expect(
      shouldShowMessageSkeleton({
        isSearchLoading: false,
        threadReady: false,
      }),
    ).toBe(true);
    expect(
      shouldShowMessageSkeleton({
        messageId: 42,
        isSearchLoading: true,
        threadReady: true,
      }),
    ).toBe(true);
  });

  it('lets a loaded or empty settled thread render instead of blocking on the skeleton', () => {
    expect(threadReadyFromStoredCount(2)).toBe(true);
    expect(
      shouldShowMessageSkeleton({
        isSearchLoading: false,
        threadReady: true,
      }),
    ).toBe(false);
    expect(
      shouldShowMessageSkeleton({
        messageId: 42,
        isSearchLoading: false,
        threadReady: false,
      }),
    ).toBe(false);
  });
});

describe('conversation skeleton', () => {
  it('shows the list placeholder only while the first page has no rows', () => {
    expect(shouldShowConversationSkeleton(true, 0)).toBe(true);
    expect(shouldShowConversationSkeleton(true, 4)).toBe(false);
    expect(shouldShowConversationSkeleton(false, 0)).toBe(false);
  });

  it('varies row widths and keeps a negative index on the first pattern', () => {
    expect(conversationSkeletonRow(0)).not.toEqual(conversationSkeletonRow(1));
    expect(conversationSkeletonRow(-1)).toEqual(conversationSkeletonRow(0));
    expect(MESSAGE_SKELETON_BARS.some(bar => bar.align === 'left')).toBe(true);
    expect(MESSAGE_SKELETON_BARS.some(bar => bar.align === 'right')).toBe(true);
  });
});
