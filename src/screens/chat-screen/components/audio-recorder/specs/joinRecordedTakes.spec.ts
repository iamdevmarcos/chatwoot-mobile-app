import RNFS from 'react-native-fs';

import { concatM4aFiles } from '@/utils/audioConverter';
import { encodeBase64 } from '@/utils/audioBytes';

import { joinRecordedTakes } from '../joinRecordedTakes';

jest.mock('react-native-fs', () => ({
  CachesDirectoryPath: '/caches',
  readFile: jest.fn(),
  writeFile: jest.fn(),
  unlink: jest.fn(),
}));

jest.mock('@/utils/audioConverter', () => ({
  concatM4aFiles: jest.fn(),
}));

const files = RNFS as jest.Mocked<typeof RNFS>;
const joinM4a = concatM4aFiles as jest.Mock;

describe('joinRecordedTakes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    files.readFile.mockResolvedValue(encodeBase64(new Uint8Array([1, 2])) as never);
    files.writeFile.mockResolvedValue(undefined as never);
    files.unlink.mockResolvedValue(undefined as never);
    joinM4a.mockImplementation(async (paths: string[]) => `/caches/${paths.length}.m4a`);
  });

  it('keeps a single take and does not touch the file', async () => {
    await expect(joinRecordedTakes(['/tmp/audio-0-0.m4a'], 'm4a')).resolves.toBe(
      '/tmp/audio-0-0.m4a',
    );
    expect(files.readFile).not.toHaveBeenCalled();
    expect(files.unlink).not.toHaveBeenCalled();
  });

  it('rejects an empty recording', async () => {
    await expect(joinRecordedTakes([], 'aac')).rejects.toThrow('No recording to join');
  });

  it('writes one adts stream from the paused takes and removes the pieces', async () => {
    await expect(joinRecordedTakes(['/tmp/a.aac', '/tmp/b.aac'], 'aac')).resolves.toMatch(
      /\/caches\/voice_join_\d+\.aac$/,
    );
    expect(files.writeFile).toHaveBeenCalledWith(
      expect.stringMatching(/\.aac$/),
      encodeBase64(new Uint8Array([1, 2, 1, 2])),
      'base64',
    );
    expect(files.unlink).toHaveBeenCalledWith('/tmp/a.aac');
    expect(files.unlink).toHaveBeenCalledWith('/tmp/b.aac');
  });

  it('asks the platform joiner for m4a takes and removes the pieces', async () => {
    await expect(joinRecordedTakes(['/tmp/a.m4a', '/tmp/b.m4a'], 'm4a')).resolves.toBe(
      '/caches/2.m4a',
    );
    expect(joinM4a).toHaveBeenCalledWith(['/tmp/a.m4a', '/tmp/b.m4a']);
    expect(files.unlink).toHaveBeenCalledTimes(2);
  });
});
