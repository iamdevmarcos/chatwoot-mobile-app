import RNFS from 'react-native-fs';

import { concatBytes, decodeBase64, encodeBase64 } from '@/utils/audioBytes';
import { concatM4aFiles } from '@/utils/audioConverter';

import { joinStrategy } from './recordingPhase';

export type TakeExtension = 'm4a' | 'aac';

const discardInputs = async (paths: string[]) => {
  await Promise.all(paths.map(path => RNFS.unlink(path).catch(() => undefined)));
};

export async function joinRecordedTakes(
  paths: string[],
  extension: TakeExtension,
): Promise<string> {
  const strategy = joinStrategy(paths.length, extension);
  if (strategy === 'single') {
    if (!paths[0]) throw new Error('No recording to join');
    return paths[0];
  }
  if (strategy === 'm4a') {
    const joined = await concatM4aFiles(paths);
    await discardInputs(paths);
    return joined;
  }

  const buffers = await Promise.all(
    paths.map(async path => decodeBase64(await RNFS.readFile(path, 'base64'))),
  );
  const joined = concatBytes(buffers);
  const outputPath = `${RNFS.CachesDirectoryPath}/voice_join_${Date.now()}.${extension}`;
  await RNFS.writeFile(outputPath, encodeBase64(joined), 'base64');
  await discardInputs(paths);
  return outputPath;
}
