import { COLOR_BRAND } from '@/theme/brandColors';

export const LOGIN_GREEN = COLOR_BRAND;

export const RING_RADIUS = 36;
export const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
export const RING_DASH_START = 95;
export const SPIN_DEG_PER_MS = 0.36;

export const PRESS_DELAY_MS = 110;
export const COLLAPSE_MS = 420;
export const COLLAPSE_HOLD_MS = 480;
export const LABEL_FADE_MS = 150;
export const TRAVEL_MS = 520;
export const BUTTON_FADE_MS = 220;
export const MARK_IN_MS = 260;
export const MIN_SPIN_MS = 1000;
export const CLOSE_MS = 750;
export const CHIME_PROGRESS = 0.55;
export const AFTER_CLOSE_MS = 60;
export const PULSE_MS = 260;
export const BEFORE_WIPE_MS = 220;
export const WIPE_MS = 620;
export const WIPE_FADE_MS = 420;
export const FORM_FADE_MS = 300;
export const FORM_SHIFT = -8;
export const MARK_SIZE = 112;
export const MARK_FROM_SCALE = 0.55;
export const PULSE_SCALE = 1.14;
export const WIPE_DIAMETER = 88;

const WIPE_OVERSHOOT = 1.12;

export interface ButtonOrigin {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RingFrame {
  angle: number;
  dash: number;
  arcRotation: number;
  dotsOpacity: number;
  playChime: boolean;
}

function clamp01(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

export function spinAngle(current: number, deltaMs: number) {
  if (!Number.isFinite(current)) {
    return 0;
  }
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
    return current;
  }
  return current + deltaMs * SPIN_DEG_PER_MS;
}

export function closeTargetAngle(angle: number) {
  const safe = Number.isFinite(angle) ? angle : 0;
  return Math.ceil(safe / 360) * 360 + 360;
}

export function closeRingFrame(progress: number, startAngle: number): RingFrame {
  const p = clamp01(progress);
  const eased = 1 - (1 - p) ** 3;
  const safeStart = Number.isFinite(startAngle) ? startAngle : 0;
  const target = closeTargetAngle(safeStart);
  const dash = RING_DASH_START + (RING_CIRCUMFERENCE - RING_DASH_START) * p ** 1.4;
  return {
    angle: safeStart + (target - safeStart) * eased,
    dash,
    arcRotation: -(dash / RING_CIRCUMFERENCE) * 180,
    dotsOpacity: Math.max(0, 1 - p * 1.6),
    playChime: p > CHIME_PROGRESS,
  };
}

export function initialArcRotation() {
  return closeRingFrame(0, 0).arcRotation;
}

export function travelToCenter(origin: ButtonOrigin, screenWidth: number, screenHeight: number) {
  if (
    screenWidth <= 0 ||
    screenHeight <= 0 ||
    origin.width <= 0 ||
    origin.height <= 0 ||
    !Number.isFinite(origin.x) ||
    !Number.isFinite(origin.y)
  ) {
    return { x: 0, y: 0 };
  }
  return {
    x: screenWidth / 2 - (origin.x + origin.width / 2),
    y: screenHeight / 2 - (origin.y + origin.height / 2),
  };
}

export function wipeScaleForScreen(width: number, height: number) {
  if (width <= 0 || height <= 0) {
    return 1;
  }
  const coverRadius = Math.hypot(width, height) / 2;
  return (coverRadius / (WIPE_DIAMETER / 2)) * WIPE_OVERSHOOT;
}

export function waitRemaining(startedAt: number, minimumMs: number, now: number) {
  if (!Number.isFinite(startedAt) || !Number.isFinite(now) || !Number.isFinite(minimumMs)) {
    return 0;
  }
  return Math.max(0, minimumMs - (now - startedAt));
}
