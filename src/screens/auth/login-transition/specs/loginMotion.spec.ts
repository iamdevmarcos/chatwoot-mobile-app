import {
  closeRingFrame,
  closeTargetAngle,
  initialArcRotation,
  RING_CIRCUMFERENCE,
  RING_DASH_START,
  spinAngle,
  travelToCenter,
  waitRemaining,
  wipeScaleForScreen,
} from '@/screens/auth/login-transition/loginMotion';

describe('spinAngle', () => {
  it('advances one turn per second', () => {
    expect(spinAngle(10, 1000)).toBeCloseTo(370);
  });

  it('ignores a clock that jumps backwards or is not a number', () => {
    expect(spinAngle(10, -20)).toBe(10);
    expect(spinAngle(10, Number.NaN)).toBe(10);
    expect(spinAngle(Number.NaN, 16)).toBe(0);
  });
});

describe('closeTargetAngle', () => {
  it('always finishes at least one full turn ahead', () => {
    expect(closeTargetAngle(0)).toBe(360);
    expect(closeTargetAngle(360)).toBe(720);
    expect(closeTargetAngle(400)).toBe(1080);
  });

  it('treats a broken angle as the start of the ring', () => {
    expect(closeTargetAngle(Number.NaN)).toBe(360);
  });
});

describe('closeRingFrame', () => {
  it('starts as the open mark and closes with the chime after the midpoint', () => {
    const open = closeRingFrame(0, 20);
    expect(open.angle).toBe(20);
    expect(open.dash).toBe(RING_DASH_START);
    expect(open.dotsOpacity).toBe(1);
    expect(open.playChime).toBe(false);
    expect(open.arcRotation).toBeCloseTo(initialArcRotation());

    const closed = closeRingFrame(1, 20);
    expect(closed.angle).toBe(closeTargetAngle(20));
    expect(closed.dash).toBeCloseTo(RING_CIRCUMFERENCE);
    expect(closed.arcRotation).toBeCloseTo(-180);
    expect(closed.dotsOpacity).toBe(0);
    expect(closed.playChime).toBe(true);
  });

  it('does not play the chime on the boundary and clamps out-of-range progress', () => {
    expect(closeRingFrame(0.55, 0).playChime).toBe(false);
    expect(closeRingFrame(0.56, 0).playChime).toBe(true);

    const invalid = closeRingFrame(Number.NaN, 20);
    expect(invalid.angle).toBe(20);
    expect(invalid.playChime).toBe(false);

    const overshot = closeRingFrame(2, 20);
    expect(overshot.dash).toBeCloseTo(RING_CIRCUMFERENCE);
    expect(overshot.dotsOpacity).toBe(0);
  });
});

describe('travelToCenter', () => {
  it('moves the button center to the middle of the screen', () => {
    expect(travelToCenter({ x: 20, y: 100, width: 200, height: 56 }, 390, 844)).toEqual({
      x: 390 / 2 - 120,
      y: 844 / 2 - 128,
    });
  });

  it('stays put when the button or the screen has no size', () => {
    expect(travelToCenter({ x: 20, y: 100, width: 0, height: 56 }, 390, 844)).toEqual({
      x: 0,
      y: 0,
    });
    expect(travelToCenter({ x: 20, y: 100, width: 200, height: 56 }, 0, 844)).toEqual({
      x: 0,
      y: 0,
    });
  });
});

describe('wipeScaleForScreen', () => {
  it('grows past the screen diagonal', () => {
    const scale = wipeScaleForScreen(390, 844);
    const cover = Math.hypot(390, 844) / 2 / 44;
    expect(scale).toBeGreaterThan(cover);
  });

  it('does not explode when the screen size is missing', () => {
    expect(wipeScaleForScreen(0, 844)).toBe(1);
    expect(wipeScaleForScreen(390, -1)).toBe(1);
  });
});

describe('waitRemaining', () => {
  it('keeps the spinner up for the minimum spin', () => {
    expect(waitRemaining(1000, 1000, 1400)).toBe(600);
  });

  it('does not add time once the minimum has passed', () => {
    expect(waitRemaining(1000, 1000, 2500)).toBe(0);
    expect(waitRemaining(Number.NaN, 1000, 2500)).toBe(0);
  });
});
