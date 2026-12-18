export type TourTarget = 'account' | 'events' | 'inboxes' | 'unowned';

export type TourStepId = 'welcome' | TourTarget | 'done';

export type TourStep = {
  id: TourStepId;
  target: TourTarget | null;
};

export type TourRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TourSize = {
  width: number;
  height: number;
};

export type TooltipPlacement = 'center' | 'above' | 'below';

export const SPOTLIGHT_PADDING = 6;
export const SCROLL_TOP_GAP = 24;
export const SECTION_TOP_INSET = 24;
export const CARD_GAP = 12;
export const SCREEN_MARGIN = 16;

export function buildTourSteps(input: {
  hasInboxes: boolean;
  unownedVisible: boolean;
}): TourStep[] {
  const steps: TourStep[] = [
    { id: 'welcome', target: null },
    { id: 'account', target: 'account' },
    { id: 'events', target: 'events' },
  ];
  if (input.hasInboxes) {
    steps.push({ id: 'inboxes', target: 'inboxes' });
  }
  if (input.hasInboxes && input.unownedVisible) {
    steps.push({ id: 'unowned', target: 'unowned' });
  }
  steps.push({ id: 'done', target: null });
  return steps;
}

export function spotlightRect(target: TourRect, container: TourSize, padding: number): TourRect {
  const left = Math.max(0, target.x - padding);
  const top = Math.max(0, target.y - padding);
  const right = Math.min(container.width, target.x + target.width + padding);
  const bottom = Math.min(container.height, target.y + target.height + padding);
  return { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export function relativeToContainer(target: TourRect, container: TourRect): TourRect {
  return {
    x: target.x - container.x,
    y: target.y - container.y,
    width: target.width,
    height: target.height,
  };
}

export function trimTopInset(rect: TourRect, inset: number): TourRect {
  const trimmed = Math.min(inset, rect.height);
  return { ...rect, y: rect.y + trimmed, height: rect.height - trimmed };
}

export function tooltipPlacement(
  spotlight: TourRect | null,
  container: TourSize,
): TooltipPlacement {
  if (!spotlight) {
    return 'center';
  }
  const spaceAbove = spotlight.y;
  const spaceBelow = container.height - (spotlight.y + spotlight.height);
  return spaceBelow >= spaceAbove ? 'below' : 'above';
}

export function scrollOffsetForTarget(targetY: number, topGap: number): number {
  return Math.max(0, targetY - topGap);
}

export function scrollGapForCard(cardHeight: number, topInset: number): number {
  return Math.max(SCROLL_TOP_GAP, cardHeight + CARD_GAP + SCREEN_MARGIN + topInset);
}

export function nextStepIndex(current: number, stepCount: number): number | null {
  const next = current + 1;
  return next < stepCount ? next : null;
}
