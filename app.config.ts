import { existsSync } from 'fs';
import { join } from 'path';
import { ConfigContext, ExpoConfig } from 'expo/config';

const noPush = process.env.NO_PUSH === 'true';
const sentryOrganization = process.env.EXPO_PUBLIC_SENTRY_ORG_NAME;
const sentryProject = process.env.EXPO_PUBLIC_SENTRY_PROJECT_NAME;

const sentryPlugin: NonNullable<ExpoConfig['plugins']> =
  sentryOrganization && sentryProject
    ? [
        [
          '@sentry/react-native',
          {
            url: 'https://sentry.io/',
            project: sentryProject,
            organization: sentryOrganization,
          },
        ],
      ]
    : [];

const googleServicesFile = (configured: string | undefined, fallback: string) => {
  const candidate = configured || fallback;
  if (!candidate) {
    return undefined;
  }
  const absolute = candidate.startsWith('/') ? candidate : join(__dirname, candidate);
  return existsSync(absolute) ? absolute : undefined;
};

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    name: 'CriaChat',
    slug: process.env.EXPO_PUBLIC_APP_SLUG || 'chatwoot-mobile',
    version: '4.11.6',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    scheme: 'chatwootapp',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.criachat.app',
      infoPlist: {
        UIViewControllerBasedStatusBarAppearance: false,
        NSCameraUsageDescription:
          'This app requires access to the camera to upload images and videos.',
        NSPhotoLibraryUsageDescription:
          'This app requires access to the photo library to upload images.',
        NSMicrophoneUsageDescription:
          'O CriaChat usa o microfone para chamadas e para gravar mensagens de áudio e vídeos.',
        NSAppleMusicUsageDescription:
          'This app does not use Apple Music, but a system API may require this permission.',
        UIBackgroundModes: ['fetch', 'remote-notification', 'audio', 'voip'],
        ITSAppUsesNonExemptEncryption: false,
      },
      googleServicesFile: googleServicesFile(
        process.env.EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE,
        './GoogleService-Info.plist',
      ),
      entitlements: noPush ? {} : { 'aps-environment': 'production' },
      associatedDomains: noPush ? undefined : ['applinks:app.chatwoot.com'],
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/android/adaptive-icon.png',
        monochromeImage: './assets/android/adaptive-icon-monochrome.png',
        backgroundColor: '#70F250',
      },
      package: 'com.criachat.app',
      permissions: [
        'android.permission.CAMERA',
        'android.permission.RECORD_AUDIO',
        'android.permission.POST_NOTIFICATIONS',
        'android.permission.USE_FULL_SCREEN_INTENT',
        'android.permission.FOREGROUND_SERVICE',
        'android.permission.FOREGROUND_SERVICE_MICROPHONE',
        'android.permission.MANAGE_OWN_CALLS',
      ],
      googleServicesFile: googleServicesFile(
        process.env.EXPO_PUBLIC_ANDROID_GOOGLE_SERVICES_FILE,
        './google-services.json',
      ),
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'app.chatwoot.com',
              pathPrefix: '/app/accounts/',
              pathPattern: '/*/conversations/*',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
        {
          action: 'VIEW',
          data: [
            {
              scheme: 'chatwootapp',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      eas: {
        projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
        storybookEnabled: process.env.EXPO_STORYBOOK_ENABLED,
      },
    },
    owner: 'chatwoot',
    plugins: [
      'expo-secure-store',
      'expo-font',
      'expo-image',
      'expo-status-bar',
      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          resizeMode: 'contain',
          backgroundColor: '#70F250',
          imageWidth: 176,
        },
      ],
      [
        'react-native-permissions',
        {
          iosPermissions: ['Camera', 'PhotoLibrary', 'MediaLibrary', 'Notifications', 'Microphone'],
        },
      ],
      ...sentryPlugin,
      'expo-web-browser',
      ['expo-camera', { barcodeScannerEnabled: false }],
      [
        'expo-media-library',
        { granularPermissions: ['photo', 'video'], preventAutomaticLimitedAccessAlert: true },
      ],
      '@config-plugins/react-native-webrtc',
      '@react-native-community/datetimepicker',
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // compileSdk/targetSdk 36 = Expo SDK 54 / RN 0.81 default (Android 16).
          // notifee (issue #808) needs compileSdk >= 35, satisfied by 36.
          ios: {
            enableSceneSupport: true,
          },
          android: {
            minSdkVersion: 24,
            compileSdkVersion: 36,
            targetSdkVersion: 36,
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            extraProguardRules: [
              '-dontwarn com.google.mlkit.vision.barcode.**',
              '-dontwarn com.google.mlkit.vision.codescanner.**',
              '-dontwarn com.google.mlkit.vision.common.InputImage',
            ].join('\n'),
          },
        },
      ],
      './with-ffmpeg-pod.js',
      './with-legacy-audio-storage.js',
      './with-android-notification-channel.js',
      './with-notifee-maven-repo.js',
      './with-ios-modular-headers.js',
    ],
  };
};
