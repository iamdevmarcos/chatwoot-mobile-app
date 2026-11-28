import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  AVEncodingOption,
  OutputFormatAndroidType,
  RecordBackType,
} from 'react-native-audio-recorder-player';
import Animated, {
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import * as Sentry from '@sentry/react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

import { TEXT_INPUT_CONTAINER_HEIGHT } from '@/constants';
import { SendIcon, Trash } from '@/svg-icons';
import { Icon } from '@/components-next';
import { useAppDispatch, useAppSelector } from '@/hooks';
import {
  addNewCachePath,
  selectLocalRecordedAudioCacheFilePaths,
} from '@/store/conversation/localRecordedAudioCacheSlice';
import { selectIsPrivateMessage } from '@/store/conversation/sendMessageSlice';
import { convertAacToWav } from '@/utils/audioConverter';
import type { AttachmentFile } from '@/store/conversation/conversationTypes';
import i18n from '@/i18n';
import { useHaptic } from '@/utils';

import { formatRecordingClock } from './recordingClock';
import { normalizeRecordedPath, playbackUri, recordedFileName } from './recordedPath';
import { requestVoiceNoteMicrophone, showVoiceNotePermissionAlert } from './voiceNotePermission';

const ARPlayer = new AudioRecorderPlayer();

const IOS_SAMPLE_RATE = 44100;
const IOS_CHANNELS = 2;
const ANDROID_SAMPLE_RATE = 16000;
const ANDROID_BIT_RATE = 128000;
const ANDROID_CHANNELS = 2;
const PULSE_MS = 700;

const RecordingDot = () => {
  const tailwind = useTailwind();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.25, { duration: PULSE_MS }), -1, true);
  }, [opacity]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[tailwind.style('h-2.5 w-2.5 rounded-full bg-red-600'), pulseStyle]} />
  );
};

export const AudioRecorder = ({
  onRecordingComplete,
  onDismiss,
  audioFormat,
}: {
  onRecordingComplete: (audioFile: AttachmentFile) => void;
  onDismiss: () => void;
  audioFormat: 'audio/m4a' | 'audio/wav';
}) => {
  const tailwind = useTailwind();
  const localRecordedAudioCacheFilePaths = useAppSelector(selectLocalRecordedAudioCacheFilePaths);
  const isPrivate = useAppSelector(selectIsPrivateMessage);
  const dispatch = useAppDispatch();
  const hapticSelection = useHaptic();
  const hapticRef = useRef(hapticSelection);
  hapticRef.current = hapticSelection;
  const [isSending, setIsSending] = useState(false);
  const [isAudioRecording, setIsAudioRecording] = useState(false);
  const [recorderData, setRecorderData] = useState<RecordBackType | undefined>(undefined);
  const hasStoppedRef = useRef(false);
  const sequenceRef = useRef(localRecordedAudioCacheFilePaths.length);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const stopRecorder = async () => {
    if (hasStoppedRef.current) return '';
    hasStoppedRef.current = true;
    try {
      return await ARPlayer.stopRecorder();
    } catch {
      return '';
    } finally {
      ARPlayer.removeRecordBackListener();
    }
  };

  useEffect(() => {
    let active = true;
    const path = Platform.select({
      ios: recordedFileName(sequenceRef.current, 'm4a'),
      android: `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${recordedFileName(sequenceRef.current, 'aac')}`,
    });

    const begin = async () => {
      try {
        const permission = await requestVoiceNoteMicrophone();
        if (!active || hasStoppedRef.current) return;
        if (permission !== 'granted') {
          showVoiceNotePermissionAlert(permission);
          onDismissRef.current();
          return;
        }
        ARPlayer.addRecordBackListener((recordingMeta: RecordBackType) => {
          if (active) setRecorderData(recordingMeta);
        });
        const value = await ARPlayer.startRecorder(path, {
          AVFormatIDKeyIOS: AVEncodingOption.aac,
          AVNumberOfChannelsKeyIOS: IOS_CHANNELS,
          AVSampleRateKeyIOS: IOS_SAMPLE_RATE,
          AudioSourceAndroid: AudioSourceAndroidType.MIC,
          OutputFormatAndroid: OutputFormatAndroidType.AAC_ADTS,
          AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
          AudioSamplingRateAndroid: ANDROID_SAMPLE_RATE,
          AudioEncodingBitRateAndroid: ANDROID_BIT_RATE,
          AudioChannelsAndroid: ANDROID_CHANNELS,
        });
        if (!active || hasStoppedRef.current) return;
        if (value) {
          setIsAudioRecording(true);
          hapticRef.current?.();
        }
      } catch (error) {
        if (!active || hasStoppedRef.current) return;
        Sentry.captureException(error);
        Alert.alert(
          i18n.t('CONVERSATION.VOICE_NOTE.MICROPHONE_TITLE'),
          i18n.t('CONVERSATION.VOICE_NOTE.PREPARE_ERROR'),
        );
        onDismissRef.current();
      }
    };

    void begin();

    return () => {
      active = false;
      if (!hasStoppedRef.current) {
        hasStoppedRef.current = true;
        ARPlayer.stopRecorder().catch(() => undefined);
        ARPlayer.removeRecordBackListener();
      }
    };
    // Recording starts once, when the bar opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createAudioFile = async (value: string): Promise<AttachmentFile> => {
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    let finalPath = normalizeRecordedPath(value, platform);

    if (platform === 'ios' && audioFormat === 'audio/wav') {
      finalPath = normalizeRecordedPath(await convertAacToWav(finalPath), 'ios');
    }

    const stats = await ReactNativeBlobUtil.fs.stat(finalPath);
    const extension = platform === 'android' ? 'aac' : audioFormat === 'audio/wav' ? 'wav' : 'm4a';
    const type = platform === 'android' ? 'audio/aac' : audioFormat;
    const fileName = recordedFileName(sequenceRef.current, extension);

    return {
      uri: playbackUri(finalPath, platform),
      originalPath: finalPath,
      type,
      fileName,
      name: fileName,
      fileSize: stats.size,
    };
  };

  const cancelRecording = () => {
    if (isSending) return;
    stopRecorder().finally(() => onDismissRef.current());
  };

  const sendRecordedMessage = () => {
    if (!isAudioRecording || isSending) return;
    setIsSending(true);
    stopRecorder()
      .then(async value => {
        if (!value) {
          Alert.alert(
            i18n.t('CONVERSATION.VOICE_NOTE.MICROPHONE_TITLE'),
            i18n.t('CONVERSATION.VOICE_NOTE.PREPARE_ERROR'),
          );
          onDismissRef.current();
          return;
        }
        try {
          const audioFile = await createAudioFile(value);
          dispatch(addNewCachePath(audioFile.originalPath ?? audioFile.uri));
          onDismissRef.current();
          onRecordingComplete(audioFile);
        } catch (error) {
          Sentry.captureException(error);
          Alert.alert(
            i18n.t('CONVERSATION.VOICE_NOTE.MICROPHONE_TITLE'),
            i18n.t('CONVERSATION.VOICE_NOTE.PREPARE_ERROR'),
          );
          onDismissRef.current();
        }
      })
      .finally(() => setIsSending(false));
  };

  const canSend = isAudioRecording && !isSending;
  const sendColor = isPrivate ? 'bg-amber-700' : 'bg-[#70F250]';
  const sendStroke = isPrivate ? 'white' : '#0C0C0C';

  return (
    <Animated.View
      exiting={SlideOutDown.mass(1).damping(18).stiffness(105)}
      entering={SlideInDown.mass(1).damping(18).stiffness(105)}
      accessibilityRole="none"
      accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.RECORDING')}
      style={tailwind.style(
        'px-3 flex flex-row items-center overflow-hidden gap-2',
        `max-h-[${TEXT_INPUT_CONTAINER_HEIGHT}px]`,
      )}>
      <Pressable
        onPress={cancelRecording}
        disabled={isSending}
        accessibilityRole="button"
        accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.CANCEL')}
        style={tailwind.style('h-10 w-10 flex items-center justify-center')}>
        <Icon icon={<Trash />} size={26} />
      </Pressable>
      <View
        style={tailwind.style(
          'flex-1 bg-gray-100 px-3 py-2 rounded-2xl min-h-9 flex flex-row items-center gap-2',
        )}>
        <RecordingDot />
        <Animated.Text
          style={tailwind.style(
            'text-md leading-[18px] font-inter-medium-24 tracking-[0.32px] text-gray-950',
          )}>
          {formatRecordingClock(recorderData?.currentPosition)}
        </Animated.Text>
        <Animated.Text
          style={tailwind.style('text-cxs font-inter-420-20 text-gray-700')}
          numberOfLines={1}>
          {i18n.t('CONVERSATION.VOICE_NOTE.RECORDING')}
        </Animated.Text>
      </View>
      <Pressable
        disabled={!canSend}
        onPress={sendRecordedMessage}
        accessibilityRole="button"
        accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.SEND')}
        accessibilityState={{ disabled: !canSend, busy: isSending }}
        style={tailwind.style('h-10 w-10 flex items-center justify-center')}>
        <Animated.View
          style={tailwind.style(
            'flex items-center justify-center h-9 w-9 rounded-full',
            canSend ? sendColor : 'bg-gray-300',
          )}>
          <Icon
            icon={<SendIcon strokeWidth={2.4} stroke={canSend ? sendStroke : '#0C0C0C'} />}
            size={18}
          />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};
