import { nextPlaybackSpeed } from '../playbackSpeed';

describe('nextPlaybackSpeed', () => {
  it('goes through every speed and back to normal', () => {
    const speeds = [1];
    for (let tap = 0; tap < 5; tap += 1) speeds.push(nextPlaybackSpeed(speeds[tap]));
    expect(speeds).toEqual([1, 1.5, 2, 2.5, 3, 1]);
  });

  it('returns to normal from an unknown speed', () => {
    expect(nextPlaybackSpeed(7)).toBe(1);
  });
});
