import { knownAudioDuration, loadAudioDuration } from '../audioDuration';

type StatusListener = (event: { status: string }) => void;

type PlayerDouble = {
  uri: string;
  duration: number;
  release: jest.Mock;
  emit: StatusListener;
};

const mockPlayers: PlayerDouble[] = [];

jest.mock('expo-video', () => ({
  createVideoPlayer: ({ uri }: { uri: string }) => {
    const player = {
      uri,
      muted: false,
      duration: 0,
      release: jest.fn(),
      emit: (() => undefined) as StatusListener,
      addListener: (_: string, listener: StatusListener) => {
        player.emit = listener;
        return { remove: jest.fn() };
      },
    };
    mockPlayers.push(player);
    return player;
  },
}));

const settle = async () => {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
};

describe('loadAudioDuration', () => {
  beforeEach(() => {
    mockPlayers.length = 0;
  });

  it('reads the length once and remembers it', async () => {
    const first = loadAudioDuration('https://cdn/a.ogg');
    const second = loadAudioDuration('https://cdn/a.ogg');
    await settle();
    mockPlayers[0].duration = 23.4;
    mockPlayers[0].emit({ status: 'readyToPlay' });

    await expect(first).resolves.toBe(23400);
    await expect(second).resolves.toBe(23400);
    expect(knownAudioDuration('https://cdn/a.ogg')).toBe(23400);
    expect(mockPlayers).toHaveLength(1);
    expect(mockPlayers[0].release).toHaveBeenCalledTimes(1);
  });

  it('moves on to the next audio when one cannot be read, and tries it again later', async () => {
    const broken = loadAudioDuration('https://cdn/broken.ogg');
    const next = loadAudioDuration('https://cdn/b.ogg');
    await settle();
    expect(mockPlayers).toHaveLength(1);
    mockPlayers[0].emit({ status: 'error' });
    await expect(broken).resolves.toBe(0);
    await settle();
    mockPlayers[1].duration = 5;
    mockPlayers[1].emit({ status: 'readyToPlay' });
    await expect(next).resolves.toBe(5000);

    void loadAudioDuration('https://cdn/broken.ogg');
    await settle();
    expect(mockPlayers[2].uri).toBe('https://cdn/broken.ogg');
    mockPlayers[2].emit({ status: 'error' });
  });
});
