export const SLIDER_KNOB_SIZE = 16;
export const SLIDER_TRACK_HEIGHT = 6;
export const SLIDER_HIT_HEIGHT = 44;
export const SLIDER_AXIS_SLOP = 12;

export function sliderTravel(trackWidth: number): number {
  'worklet';
  return Math.max(trackWidth - SLIDER_KNOB_SIZE, 0);
}

export function sliderOffset(position: number, trackWidth: number, duration: number): number {
  'worklet';
  const travel = sliderTravel(trackWidth);
  if (duration <= 0 || travel === 0 || !Number.isFinite(position)) return 0;
  const ratio = Math.min(Math.max(position, 0), duration) / duration;
  return ratio * travel;
}

export function sliderOffsetFromTouch(touchX: number, trackWidth: number): number {
  'worklet';
  const travel = sliderTravel(trackWidth);
  if (trackWidth <= 0 || travel === 0 || !Number.isFinite(touchX)) return 0;
  const ratio = Math.min(Math.max(touchX, 0), trackWidth) / trackWidth;
  return ratio * travel;
}

export function sliderSeekPosition(offset: number, trackWidth: number, duration: number): number {
  'worklet';
  const travel = sliderTravel(trackWidth);
  if (duration <= 0 || travel === 0 || !Number.isFinite(offset)) return 0;
  const ratio = Math.min(Math.max(offset, 0), travel) / travel;
  return ratio * duration;
}
