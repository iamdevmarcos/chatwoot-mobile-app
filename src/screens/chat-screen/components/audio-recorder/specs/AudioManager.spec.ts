import {
  AudioStatus,
  pausePlayer,
  resumePlayer,
  seekTo,
  setPlayerSpeed,
  startPlayer,
  stopPlayer,
  stopPlayerFor,
} from '../AudioManager';

type PlayerDouble = {
  startPlayer: jest.Mock;
  seekToPlayer: jest.Mock;
  pausePlayer: jest.Mock;
  resumePlayer: jest.Mock;
  stopPlayer: jest.Mock;
  removePlayBackListener: jest.Mock;
  addPlayBackListener: jest.Mock;
  setPlaybackSpeed: jest.Mock;
};

jest.mock('react-native-audio-recorder-player', () => {
  const created: PlayerDouble[] = [];
  const nextStart: { run?: () => Promise<string> } = {};

  class AudioRecorderPlayer {
    startPlayer = jest.fn(() => {
      const run = nextStart.run ?? (async () => '');
      nextStart.run = undefined;
      return run();
    });
    seekToPlayer = jest.fn(async () => undefined);
    pausePlayer = jest.fn(async () => undefined);
    resumePlayer = jest.fn(async () => undefined);
    stopPlayer = jest.fn(async () => undefined);
    removePlayBackListener = jest.fn();
    addPlayBackListener = jest.fn();
    setPlaybackSpeed = jest.fn(async () => undefined);

    constructor() {
      created.push(this as unknown as PlayerDouble);
    }
  }

  return { __esModule: true, default: AudioRecorderPlayer, created, nextStart };
});

const players = () =>
  (jest.requireMock('react-native-audio-recorder-player') as { created: PlayerDouble[] }).created;

const nextStart = () =>
  (
    jest.requireMock('react-native-audio-recorder-player') as {
      nextStart: { run?: () => Promise<string> };
    }
  ).nextStart;

const clip = 'file:///cache/note.m4a';
const otherClip = 'file:///cache/other.m4a';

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

describe('startPlayer', () => {
  beforeEach(async () => {
    await stopPlayer();
    players().length = 0;
    nextStart().run = undefined;
  });

  it('rejects a clip that cannot open and plays it on the next try', async () => {
    nextStart().run = () => Promise.reject(new Error('Prepare failed'));

    await expect(startPlayer(clip, () => undefined)).rejects.toThrow('Prepare failed');
    await expect(startPlayer(clip, () => undefined)).resolves.toBe(true);
  });

  it('settles the first clip without an error when another one replaces it', async () => {
    let interrupt: (error: Error) => void = () => undefined;
    nextStart().run = () => new Promise((_, reject) => (interrupt = reject));
    const statuses: AudioStatus[] = [];
    const first = startPlayer(clip, ({ status }) => statuses.push(status));
    while (players().length === 0) await Promise.resolve();
    const second = startPlayer(otherClip, () => undefined);
    interrupt(new Error('Playback was stopped before it started'));

    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
    expect(statuses).toEqual([AudioStatus.STOPPED]);
  });

  it('gives up on a clip that never starts', async () => {
    jest.useFakeTimers();
    nextStart().run = () => new Promise(() => undefined);
    const result = expect(startPlayer(clip, () => undefined)).rejects.toThrow('too long');
    await jest.advanceTimersByTimeAsync(20000);
    await result;
    jest.useRealTimers();
  });
});

describe('stopPlayerFor', () => {
  it('leaves the playing clip alone when another bubble goes away', async () => {
    await stopPlayer();
    players().length = 0;
    await startPlayer(clip, () => undefined);

    await expect(stopPlayerFor(otherClip)).resolves.toBe(false);
    expect(players()[0].stopPlayer).not.toHaveBeenCalled();

    await expect(stopPlayerFor(clip)).resolves.toBe(true);
    expect(players()[0].stopPlayer).toHaveBeenCalledTimes(1);
  });
});

describe('end of playback', () => {
  const play = async () => {
    await stopPlayer();
    players().length = 0;
    const statuses: AudioStatus[] = [];
    await startPlayer(clip, ({ status }) => statuses.push(status));
    return { statuses, emit: players()[0].addPlayBackListener.mock.calls[0][0] };
  };

  it('stops a finished clip whose last position falls short of its duration', async () => {
    const { statuses, emit } = await play();
    await emit({ currentPosition: 2900, duration: 3012, isFinished: false });
    await emit({ currentPosition: 2990, duration: 3012, isFinished: true });

    expect(statuses[statuses.length - 1]).toBe(AudioStatus.STOPPED);
    expect(players()[0].stopPlayer).toHaveBeenCalledTimes(1);
  });

  it('pauses a clip that ends long before its duration', async () => {
    const { statuses, emit } = await play();
    await emit({ currentPosition: 1000, duration: 9000, isFinished: false });
    await emit({ currentPosition: 1000, duration: 9000, isFinished: true });

    expect(statuses[statuses.length - 1]).toBe(AudioStatus.PAUSED);
  });
});

describe('playback speed', () => {
  beforeEach(async () => {
    await stopPlayer();
    await setPlayerSpeed(1);
    players().length = 0;
  });

  afterEach(() => setPlayerSpeed(1));

  it('keeps the chosen speed for the next clips', async () => {
    await startPlayer(clip, () => undefined);
    expect(players()[0].setPlaybackSpeed).not.toHaveBeenCalled();
    await setPlayerSpeed(2);
    expect(players()[0].setPlaybackSpeed).toHaveBeenCalledWith(2);

    await startPlayer(otherClip, () => undefined);
    expect(players()[1].setPlaybackSpeed).toHaveBeenCalledWith(2);
  });

  it('waits for the clip to resume, since a new speed would start a paused one', async () => {
    await startPlayer(clip, () => undefined);
    await pausePlayer();
    await setPlayerSpeed(3);
    expect(players()[0].setPlaybackSpeed).not.toHaveBeenCalled();
    await resumePlayer();
    expect(players()[0].setPlaybackSpeed).toHaveBeenCalledWith(3);
  });

  it('plays at normal speed when the device refuses the chosen one', async () => {
    await startPlayer(clip, () => undefined);
    players()[0].setPlaybackSpeed.mockRejectedValue(new Error('unsupported'));
    await expect(setPlayerSpeed(3)).resolves.toBeUndefined();
  });

  it('does not mistake the end of a fast clip for an interruption', async () => {
    const statuses: AudioStatus[] = [];
    await setPlayerSpeed(3);
    await startPlayer(clip, ({ status }) => statuses.push(status));
    const emit = players()[0].addPlayBackListener.mock.calls[0][0];
    await emit({ currentPosition: 7300, duration: 9000, isFinished: false });
    await emit({ currentPosition: 9000, duration: 9000, isFinished: true });
    expect(statuses[statuses.length - 1]).toBe(AudioStatus.STOPPED);
  });
});
