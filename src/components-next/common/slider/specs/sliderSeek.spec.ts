import { sliderOffset, sliderOffsetFromTouch, sliderSeekPosition } from '../sliderSeek';

const TRACK_WIDTH = 216;
const DURATION_MS = 10_000;

describe('sliderSeekPosition', () => {
  it('maps the middle of the bar to half the clip', () => {
    const offset = sliderOffsetFromTouch(TRACK_WIDTH / 2, TRACK_WIDTH);

    expect(sliderSeekPosition(offset, TRACK_WIDTH, DURATION_MS)).toBe(DURATION_MS / 2);
    expect(sliderOffset(DURATION_MS / 2, TRACK_WIDTH, DURATION_MS)).toBe(offset);
  });

  it('stays at the start when the clip length is unknown or the touch is outside the bar', () => {
    expect(sliderSeekPosition(40, TRACK_WIDTH, 0)).toBe(0);
    expect(sliderOffsetFromTouch(-20, TRACK_WIDTH)).toBe(0);
    expect(sliderSeekPosition(-10, TRACK_WIDTH, DURATION_MS)).toBe(0);
    expect(sliderOffset(Number.NaN, TRACK_WIDTH, DURATION_MS)).toBe(0);
  });
});
