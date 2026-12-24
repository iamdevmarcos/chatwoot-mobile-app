import { resolveHoldGesture, resolveHoldOutcome } from '../holdToRecord';

describe('hold to record', () => {
  it('keeps recording through small movements and reads the slide direction', () => {
    expect(resolveHoldGesture(-40, -30)).toBe('hold');
    expect(resolveHoldGesture(-120, 0)).toBe('cancel');
    expect(resolveHoldGesture(0, -80)).toBe('lock');
  });

  it('sends a real recording but not an accidental touch', () => {
    expect(resolveHoldOutcome('send', 2400)).toBe('send');
    expect(resolveHoldOutcome('send', 300)).toBe('hint');
    expect(resolveHoldOutcome('cancel', 2400)).toBe('cancel');
  });
});
