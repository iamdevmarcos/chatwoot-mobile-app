const { createRunOncePlugin, withAndroidManifest } = require('@expo/config-plugins');

const STORAGE_PERMISSION = 'android.permission.WRITE_EXTERNAL_STORAGE';
const MAX_SDK = '28';

function withLegacyAudioStorage(config) {
  return withAndroidManifest(config, androidConfig => {
    const manifest = androidConfig.modResults.manifest;
    const permissions = manifest['uses-permission'] ?? [];
    const existing = permissions.find(item => item.$['android:name'] === STORAGE_PERMISSION);
    if (existing) {
      existing.$['android:maxSdkVersion'] = MAX_SDK;
    } else {
      permissions.push({
        $: { 'android:name': STORAGE_PERMISSION, 'android:maxSdkVersion': MAX_SDK },
      });
    }
    manifest['uses-permission'] = permissions;
    return androidConfig;
  });
}

module.exports = createRunOncePlugin(withLegacyAudioStorage, 'with-legacy-audio-storage');
