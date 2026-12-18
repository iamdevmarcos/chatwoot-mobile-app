import {
  buildTourSteps,
  nextStepIndex,
  relativeToContainer,
  scrollGapForCard,
  scrollOffsetForTarget,
  spotlightRect,
  tooltipPlacement,
  trimTopInset,
} from '../notificationTour';

describe('buildTourSteps', () => {
  it('walks through every section when the account has inboxes and shows unowned conversations', () => {
    const ids = buildTourSteps({ hasInboxes: true, unownedVisible: true }).map(step => step.id);

    expect(ids).toEqual(['welcome', 'account', 'events', 'inboxes', 'unowned', 'done']);
  });

  it('drops the unowned step when the account hides unowned conversations', () => {
    const ids = buildTourSteps({ hasInboxes: true, unownedVisible: false }).map(step => step.id);

    expect(ids).toEqual(['welcome', 'account', 'events', 'inboxes', 'done']);
  });

  it('drops the inbox steps when the account has no inboxes for the user', () => {
    const ids = buildTourSteps({ hasInboxes: false, unownedVisible: true }).map(step => step.id);

    expect(ids).toEqual(['welcome', 'account', 'events', 'done']);
  });

  it('only points at a target on the steps that highlight something', () => {
    const steps = buildTourSteps({ hasInboxes: true, unownedVisible: true });

    expect(steps[0]?.target).toBeNull();
    expect(steps[steps.length - 1]?.target).toBeNull();
    expect(steps[1]?.target).toBe('account');
  });
});

describe('nextStepIndex', () => {
  it('moves to the following step', () => {
    expect(nextStepIndex(1, 5)).toBe(2);
  });

  it('returns null after the last step so the tour can finish', () => {
    expect(nextStepIndex(4, 5)).toBeNull();
  });
});

describe('spotlightRect', () => {
  const container = { width: 400, height: 800 };

  it('grows the target by the padding', () => {
    expect(spotlightRect({ x: 20, y: 100, width: 360, height: 200 }, container, 6)).toEqual({
      x: 14,
      y: 94,
      width: 372,
      height: 212,
    });
  });

  it('never leaves the container', () => {
    expect(spotlightRect({ x: 2, y: 2, width: 396, height: 796 }, container, 10)).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 800,
    });
  });
});

describe('relativeToContainer', () => {
  it('subtracts the container origin so window coordinates match the overlay', () => {
    expect(
      relativeToContainer(
        { x: 20, y: 150, width: 100, height: 40 },
        { x: 0, y: 30, width: 400, height: 800 },
      ),
    ).toEqual({ x: 20, y: 120, width: 100, height: 40 });
  });
});

describe('trimTopInset', () => {
  it('drops the empty space above a section', () => {
    expect(trimTopInset({ x: 0, y: 100, width: 300, height: 200 }, 24)).toEqual({
      x: 0,
      y: 124,
      width: 300,
      height: 176,
    });
  });

  it('never makes the height negative', () => {
    expect(trimTopInset({ x: 0, y: 10, width: 300, height: 10 }, 24).height).toBe(0);
  });
});

describe('tooltipPlacement', () => {
  const container = { width: 400, height: 800 };

  it('centers the card when nothing is highlighted', () => {
    expect(tooltipPlacement(null, container)).toBe('center');
  });

  it('puts the card below a target near the top', () => {
    expect(tooltipPlacement({ x: 0, y: 100, width: 400, height: 100 }, container)).toBe('below');
  });

  it('puts the card above a target near the bottom', () => {
    expect(tooltipPlacement({ x: 0, y: 600, width: 400, height: 150 }, container)).toBe('above');
  });
});

describe('scrollOffsetForTarget', () => {
  it('leaves a gap above the target', () => {
    expect(scrollOffsetForTarget(500, 24)).toBe(476);
  });

  it('does not scroll past the top', () => {
    expect(scrollOffsetForTarget(10, 24)).toBe(0);
  });
});

describe('scrollGapForCard', () => {
  it('reserves room above the target for the card and the status bar', () => {
    expect(scrollGapForCard(200, 47)).toBe(275);
  });

  it('keeps the minimum gap before the card is measured', () => {
    expect(scrollGapForCard(0, 0)).toBe(28);
  });
});
