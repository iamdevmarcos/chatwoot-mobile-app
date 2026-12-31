import en from '@/i18n/en.json';
import ptBR from '@/i18n/pt_BR.json';

import {
  buildGuidedTourSteps,
  chapterProgress,
  guidedTourLayout,
  MASCOT_RATIO,
  mascotPose,
} from '../guidedTour';
import type { GuidedTourAccess } from '../guidedTour';

const manager: GuidedTourAccess = {
  conversations: true,
  manager: true,
  assigneeTabCount: 3,
};
const seller: GuidedTourAccess = {
  conversations: true,
  manager: false,
  assigneeTabCount: 1,
};
const container = { width: 400, height: 800 };
const insets = { top: 24, bottom: 24 };

const copies = (access: GuidedTourAccess) => buildGuidedTourSteps(access).map(step => step.copy);

describe('buildGuidedTourSteps', () => {
  it('walks through conversations, CRM, kanban and settings in order', () => {
    const chapters = buildGuidedTourSteps(manager).map(step => step.chapter);

    expect([...new Set(chapters)]).toEqual(['conversations', 'crm', 'kanban', 'settings']);
    expect(chapters).toEqual(
      [...chapters].sort((left, right) => chapters.indexOf(left) - chapters.indexOf(right)),
    );
  });

  it('explains to each role only what it can do', () => {
    expect(copies(manager)).toEqual(
      expect.arrayContaining(['CRM_TITLE_TEAM', 'KANBAN_STAGES_MANAGER', 'CHATS_TABS']),
    );
    expect(copies(seller)).toEqual(
      expect.arrayContaining(['CRM_TITLE_MINE', 'KANBAN_STAGES', 'CHATS_TABS_SINGLE']),
    );
    expect(copies(seller)).not.toContain('KANBAN_STAGES_MANAGER');
  });

  it('starts at the CRM when the person cannot see conversations', () => {
    const steps = buildGuidedTourSteps({ ...seller, conversations: false });

    expect(steps[0]).toMatchObject({ id: 'welcome', chapter: 'crm' });
    expect(steps.some(step => step.chapter === 'conversations')).toBe(false);
  });

  it('has copy for every step in both languages', () => {
    const used = new Set([
      ...copies(manager),
      ...copies(seller),
      ...copies({ ...seller, conversations: false }),
    ]);

    expect(Object.keys(ptBR.GUIDED_TOUR.STEPS).sort()).toEqual([...used].sort());
    expect(Object.keys(en.GUIDED_TOUR.STEPS).sort()).toEqual([...used].sort());
  });
});

describe('chapterProgress', () => {
  it('counts inside the current chapter and leaves the welcome out', () => {
    const steps = buildGuidedTourSteps(manager);
    const last = steps.length - 1;

    expect(chapterProgress(steps, 1).current).toBe(1);
    expect(chapterProgress(steps, last)).toEqual({ current: 6, total: 6 });
  });
});

describe('mascotPose', () => {
  const steps = buildGuidedTourSteps(manager);
  const poseOf = (id: string) =>
    mascotPose(
      steps,
      steps.findIndex(step => step.id === id),
    );

  it('cheers at the start of each chapter and at the end, and runs on the swipes', () => {
    expect(['welcome', 'crm-title', 'kanban-switch', 'settings-help'].map(poseOf)).toEqual(
      Array(4).fill('thumbs-up'),
    );
    expect(poseOf('chats-swipe-left')).toBe('running');
    expect(poseOf('chats-search')).toBe('arms-crossed');
  });
});

describe('guidedTourLayout', () => {
  const layout = (y: number, height: number, width = 300, x = 16) =>
    guidedTourLayout({
      target: { x, y, width, height },
      container,
      insets,
      cardHeight: 200,
      index: 1,
    });

  it('puts the card below with the mascot under it, and above with the mascot on top', () => {
    const below = layout(100, 50);
    expect(below).toMatchObject({ cardTop: 168, tail: true });
    expect(below.mascot).toMatchObject({ feetY: 168 + 200 + 10 + 190, height: 190 });

    const above = layout(700, 50);
    expect(above).toMatchObject({ cardTop: 482, tail: false });
    expect(above.mascot).toMatchObject({ feetY: 482 });
  });

  it('keeps the mascot near a small target without leaving the screen', () => {
    const { mascot } = layout(100, 40, 40, 344);

    expect(mascot?.centerX).toBeGreaterThan(container.width / 2);
    expect((mascot?.centerX ?? 0) + (190 * MASCOT_RATIO) / 2).toBeLessThanOrEqual(container.width);
  });

  it('hides the mascot when there is no room for it', () => {
    expect(layout(100, 400).mascot).toBeNull();
  });

  it('cuts a target taller than the screen so nothing covers it', () => {
    const { spotlight, cardTop, mascot } = layout(60, 900);
    const bottom = (spotlight?.y ?? 0) + (spotlight?.height ?? 0);

    expect(cardTop).toBe(800 - insets.bottom - 16 - 200);
    expect(bottom).toBeLessThanOrEqual((mascot?.feetY ?? 0) - (mascot?.height ?? 0));
  });

  it('centers the card with the mascot on it when there is nothing to highlight', () => {
    const result = guidedTourLayout({ target: null, container, insets, cardHeight: 200, index: 0 });

    expect(result).toMatchObject({ spotlight: null, cardTop: 395 });
    expect(result.mascot).toEqual({ centerX: container.width / 2, feetY: 395, height: 190 });
  });
});
