import { Image } from 'react-native';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const CHIME = require('../../../../assets/login-chime.wav');

let player: AudioRecorderPlayer | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;

export async function playLoginChime() {
  try {
    const uri = Image.resolveAssetSource(CHIME)?.uri;
    if (!uri) {
      return;
    }
    player = player ?? new AudioRecorderPlayer();
    if (stopTimer) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }
    try {
      await player.stopPlayer();
    } catch {
      // A cold player rejects stop.
    }
    await player.startPlayer(uri);
    await player.setVolume(1);
    stopTimer = setTimeout(() => {
      player?.stopPlayer().catch(() => undefined);
      stopTimer = null;
    }, 1300);
  } catch {
    // The chime is decorative. Login still completes if audio is unavailable.
  }
}
