export const HOLD_DELAY_MS = 220;
export const CANCEL_DISTANCE = 110;
export const LOCK_DISTANCE = 70;
export const MIN_HOLD_RECORDING_MS = 1000;

export type HoldGesture = 'hold' | 'cancel' | 'lock';
export type HoldOutcome = 'send' | 'cancel';

export function resolveHoldGesture(translationX: number, translationY: number): HoldGesture {
  'worklet';
  if (translationX <= -CANCEL_DISTANCE) return 'cancel';
  if (translationY <= -LOCK_DISTANCE) return 'lock';
  return 'hold';
}

export function resolveHoldOutcome(outcome: HoldOutcome, recordedMs: number): HoldOutcome | 'hint' {
  if (outcome === 'cancel') return 'cancel';
  return recordedMs < MIN_HOLD_RECORDING_MS ? 'hint' : 'send';
}
