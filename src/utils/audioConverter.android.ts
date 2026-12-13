import RNFS from 'react-native-fs';

import { decodeBase64, encodeBase64 } from '@/utils/audioBytes';
import { AudioAttachmentSource } from '@/utils/audioSource';
import { concatMp4Audio } from '@/utils/mp4AudioConcat';

// Android's media stack plays Ogg/Opus and WebM natively, so every source is
// played from its own url.
export const preparePlayableAudio = async (source: AudioAttachmentSource): Promise<string> => {
  return source.dataUrl;
};

export const convertAacToWav = async (inputPath: string): Promise<string> => {
  return inputPath;
};

export const concatM4aFiles = async (paths: string[]): Promise<string> => {
  if (paths.length === 0) throw new Error('No recording to join');
  if (paths.length === 1) return paths[0];
  const buffers = await Promise.all(
    paths.map(async path => decodeBase64(await RNFS.readFile(path, 'base64'))),
  );
  const outputPath = `${RNFS.CachesDirectoryPath}/voice_join_${Date.now()}.m4a`;
  await RNFS.writeFile(outputPath, encodeBase64(concatMp4Audio(buffers)), 'base64');
  return outputPath;
};
