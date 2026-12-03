import { seekTo, startPlayer, stopPlayer } from '../AudioManager';

type PlayerDouble = {
  startPlayer: jest.Mock;
  seekToPlayer: jest.Mock;
  pausePlayer: jest.Mock;
  resumePlayer: jest.Mock;
  stopPlayer: jest.Mock;
  removePlayBackListener: jest.Mock;
  addPlayBackListener: jest.Mock;
};

jest.mock('react-native-audio-recorder-player', () => {
  const created: PlayerDouble[] = [];

  class AudioRecorderPlayer {
    startPlayer = jest.fn(async () => '');
    seekToPlayer = jest.fn(async () => undefined);
    pausePlayer = jest.fn(async () => undefined);
    resumePlayer = jest.fn(async () => undefined);
    stopPlayer = jest.fn(async () => undefined);
    removePlayBackListener = jest.fn();
    addPlayBackListener = jest.fn();

    constructor() {
      created.push(this as unknown as PlayerDouble);
    }
  }

  return { __esModule: true, default: AudioRecorderPlayer, created };
});

const players = () =>
  (jest.requireMock('react-native-audio-recorder-player') as { created: PlayerDouble[] }).created;

const clip = 'file:///cache/note.m4a';

describe('seekTo', () => {
  beforeEach(async () => {
    players().length = 0;
    await stopPlayer();
  });

  it('moves an open clip to the requested time', async () => {
    await startPlayer(clip, () => undefined);
    const player = players()[0];

    await expect(seekTo(2500)).resolves.toBe(true);

    expect(player.seekToPlayer).toHaveBeenCalledWith(2500);
  });

  it('refuses to seek when nothing is playing or the time is invalid', async () => {
    await expect(seekTo(2500)).resolves.toBe(false);
    await expect(seekTo(-1)).resolves.toBe(false);

    await startPlayer(clip, () => undefined, -20);

    expect(players()[0].startPlayer).toHaveBeenCalledWith(clip);
    expect(players()[0].seekToPlayer).not.toHaveBeenCalled();
  });

  it('starts a clip at the requested time when the player is closed', async () => {
    await expect(seekTo(4000)).resolves.toBe(false);

    await startPlayer(clip, () => undefined, 4000);

    expect(players()[0].seekToPlayer).toHaveBeenCalledWith(4000);
  });
});
