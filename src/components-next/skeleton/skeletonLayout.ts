export const SKELETON_SHIMMER_MS = 1400;
export const SKELETON_RADIUS = 8;
export const SKELETON_BAND_RATIO = 0.55;
export const BUBBLE_RADIUS = 20;
export const BUBBLE_TAIL_RADIUS = 4;
export const CONVERSATION_AVATAR_SIZE = 52;
export const CONVERSATION_SKELETON_COUNT = 8;
export const CONVERSATION_PAGE_SKELETON_COUNT = 2;
export const CONVERSATION_SEARCH_SKELETON_COUNT = 5;

const TITLE_WIDTHS = ['42%', '56%', '36%', '48%'] as const;
const PREVIEW_WIDTHS = ['78%', '64%', '84%', '58%'] as const;

export type MessageSkeletonAlign = 'left' | 'right';

export type MessageSkeletonBar = {
  align: MessageSkeletonAlign;
  width: `${number}%`;
  height: number;
};

export const MESSAGE_SKELETON_BARS: readonly MessageSkeletonBar[] = [
  { align: 'left', width: '68%', height: 48 },
  { align: 'left', width: '42%', height: 32 },
  { align: 'right', width: '54%', height: 36 },
  { align: 'left', width: '76%', height: 64 },
  { align: 'left', width: '38%', height: 32 },
  { align: 'right', width: '62%', height: 44 },
];

export const skeletonBandOffset = (
  progress: number,
  width: number,
  reduceMotion: boolean,
): number => {
  'worklet';
  if (reduceMotion || width <= 0) {
    return 0;
  }
  const clamped = Math.min(1, Math.max(0, progress));
  const band = Math.max(width * SKELETON_BAND_RATIO, 1);
  const start = -band;
  const end = width;
  return start + (end - start) * clamped;
};

export const conversationSkeletonRow = (index: number) => {
  const safeIndex = index < 0 ? 0 : index;
  return {
    titleWidth: TITLE_WIDTHS[safeIndex % TITLE_WIDTHS.length],
    previewWidth: PREVIEW_WIDTHS[safeIndex % PREVIEW_WIDTHS.length],
  };
};

export const MESSAGE_LIST_PREVIEW_COUNT = 1;

type MessageSkeletonInput = {
  messageId?: number;
  isSearchLoading: boolean;
  threadReady: boolean;
};

export const threadReadyFromStoredCount = (messageCount: number): boolean =>
  messageCount > MESSAGE_LIST_PREVIEW_COUNT;

export const shouldShowMessageSkeleton = ({
  messageId,
  isSearchLoading,
  threadReady,
}: MessageSkeletonInput): boolean => {
  if (messageId && isSearchLoading) {
    return true;
  }
  return !messageId && !threadReady;
};

export const shouldShowConversationSkeleton = (isLoading: boolean, rowCount: number): boolean =>
  isLoading && rowCount === 0;
