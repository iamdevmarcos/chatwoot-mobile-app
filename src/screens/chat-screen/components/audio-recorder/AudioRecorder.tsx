import { useTailwind } from '@/theme/useTailwind';
import React, { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';
import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  AVEncodingOption,
  OutputFormatAndroidType,
  PlayBackType,
  RecordBackType,
} from 'react-native-audio-recorder-player';
import Animated, {
  type SharedValue,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import * as Sentry from '@sentry/react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

import { SendIcon, Trash, VoiceNote } from '@/svg-icons';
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
import { showToast } from '@/utils/toastUtils';

import { stopPlayer as stopMessagePlayback } from './AudioManager';
import {
  androidRecordPlan,
  type AndroidRecordPlan,
  type VoiceContainer,
} from './androidRecordPlan';
import { CANCEL_DISTANCE, type HoldOutcome, resolveHoldOutcome } from './holdToRecord';
import { joinRecordedTakes, type TakeExtension } from './joinRecordedTakes';
import { formatRecordingClock } from './recordingClock';
import { appendRecordingLevel, displayedRecordingMs, meterToLevel } from './recordingLevels';
import {
  captureEnabled,
  captureGlyph,
  previewGlyph,
  showsPreviewControl,
  type CapturePhase,
} from './recordingPhase';
import { RecordingWaveform } from './RecordingWaveform';
import {
  isRecorderPath,
  normalizeRecordedPath,
  playbackUri,
  recordedFileName,
  recordedTakeName,
  type RecordedExtension,
  type RecordedPlatform,
} from './recordedPath';
import { requestVoiceNoteMicrophone, showVoiceNotePermissionAlert } from './voiceNotePermission';

const ARPlayer = new AudioRecorderPlayer();

const IOS_SAMPLE_RATE = 44100;
const IOS_CHANNELS = 2;
const PULSE_MS = 700;
const METER_INTERVAL_SECONDS = 0.1;
const CONTROL_ICON = 22;

const ANDROID_OUTPUT = {
  mpeg4: OutputFormatAndroidType.MPEG_4,
  'aac-adts': OutputFormatAndroidType.AAC_ADTS,
} as const;

const platform: RecordedPlatform = Platform.OS === 'ios' ? 'ios' : 'android';

const PauseGlyph = ({ color }: { color: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill={color}>
    <Rect x="6" y="4" width="4" height="16" rx="1" />
    <Rect x="14" y="4" width="4" height="16" rx="1" />
  </Svg>
);

const PlayGlyph = ({ color }: { color: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill={color}>
    <Path d="M8 5.2v13.6L19 12 8 5.2z" />
  </Svg>
);

const RecordingDot = ({ pulsing }: { pulsing: boolean }) => {
  const tailwind = useTailwind();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = pulsing ? withRepeat(withTiming(0.25, { duration: PULSE_MS }), -1, true) : 1;
  }, [opacity, pulsing]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[tailwind.style('h-2.5 w-2.5 rounded-full bg-ruby-800'), pulseStyle]} />
  );
};

const SlideToCancel = ({ offset }: { offset: SharedValue<number> }) => {
  const tailwind = useTailwind();
  const slideStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 + offset.value / CANCEL_DISTANCE),
    transform: [{ translateX: Math.min(0, offset.value) / 2 }],
  }));

  return (
    <Animated.View style={[tailwind.style('min-w-0 flex-1 items-center'), slideStyle]}>
      <Text
        numberOfLines={1}
        style={tailwind.style('text-sm leading-[18px] font-inter-normal-20 text-gray-900')}>
        {`‹  ${i18n.t('CONVERSATION.VOICE_NOTE.SLIDE_TO_CANCEL')}`}
      </Text>
    </Animated.View>
  );
};

export type AudioRecorderHandle = {
  finishHold: (outcome: HoldOutcome) => Promise<void>;
};

type AudioRecorderProps = {
  ref?: Ref<AudioRecorderHandle>;
  onRecordingComplete: (audioFile: AttachmentFile) => void;
  onDismiss: () => void;
  audioFormat: VoiceContainer;
  held?: boolean;
  holdOffset?: SharedValue<number>;
};

export const AudioRecorder = ({
  ref,
  onRecordingComplete,
  onDismiss,
  audioFormat,
  held = false,
  holdOffset,
}: AudioRecorderProps) => {
  const tailwind = useTailwind();
  const localRecordedAudioCacheFilePaths = useAppSelector(selectLocalRecordedAudioCacheFilePaths);
  const isPrivate = useAppSelector(selectIsPrivateMessage);
  const dispatch = useAppDispatch();
  const hapticSelection = useHaptic();
  const hapticRef = useRef(hapticSelection);
  hapticRef.current = hapticSelection;
  const [phase, setPhase] = useState<CapturePhase>('starting');
  const [isSending, setIsSending] = useState(false);
  const [recordedMs, setRecordedMs] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const alive = useRef(true);
  const recorderOpen = useRef(false);
  const takes = useRef<string[]>([]);
  const openPath = useRef('');
  const elapsedBeforeTake = useRef(0);
  const takePosition = useRef(0);
  const takeIndex = useRef(0);
  const previewPaused = useRef(false);
  const previewSession = useRef(0);
  const gate = useRef(false);
  const androidPlanRef = useRef<AndroidRecordPlan | null>(null);
  const sequenceRef = useRef(localRecordedAudioCacheFilePaths.length);
  const onDismissRef = useRef(onDismiss);
  const onCompleteRef = useRef(onRecordingComplete);
  onDismissRef.current = onDismiss;
  onCompleteRef.current = onRecordingComplete;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const ink = tailwind.color('text-gray-950') as string;
  const ruby = tailwind.color('text-ruby-800') as string;

  const stopRecorder = async () => {
    if (!recorderOpen.current) return '';
    recorderOpen.current = false;
    try {
      return await ARPlayer.stopRecorder();
    } catch {
      return '';
    } finally {
      ARPlayer.removeRecordBackListener();
    }
  };

  const deletePath = async (path: string) => {
    if (!isRecorderPath(path)) return;
    try {
      await ReactNativeBlobUtil.fs.unlink(normalizeRecordedPath(path, platform));
    } catch {
      return;
    }
  };

  const rememberMeter = (meta: RecordBackType) => {
    if (!alive.current) return;
    takePosition.current = meta.currentPosition;
    setRecordedMs(displayedRecordingMs(elapsedBeforeTake.current, meta.currentPosition));
    if (typeof meta.currentMetering === 'number') {
      setLevels(current => appendRecordingLevel(current, meterToLevel(meta.currentMetering)));
    }
  };

  const armMeter = () => {
    ARPlayer.removeRecordBackListener();
    ARPlayer.addRecordBackListener(rememberMeter);
  };

  const androidOptions = (plan: AndroidRecordPlan) => ({
    AudioSourceAndroid: AudioSourceAndroidType.MIC,
    OutputFormatAndroid: ANDROID_OUTPUT[plan.output],
    AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
    AudioSamplingRateAndroid: plan.sampleRate,
    AudioEncodingBitRateAndroid: plan.bitRate,
    AudioChannelsAndroid: plan.channels,
  });

  const startAndroidRecorder = async (take: number) => {
    const plan = androidRecordPlan(audioFormat);
    const value = await ARPlayer.startRecorder(
      `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${recordedTakeName(sequenceRef.current, take, plan.extension)}`,
      androidOptions(plan),
      true,
    );
    androidPlanRef.current = plan;
    return value;
  };

  const takeExtension = (): TakeExtension =>
    platform === 'android' ? (androidPlanRef.current?.extension ?? 'aac') : 'm4a';

  const beginTake = async (take: number) => {
    await ARPlayer.setSubscriptionDuration(METER_INTERVAL_SECONDS);
    armMeter();
    try {
      const value =
        platform === 'android'
          ? await startAndroidRecorder(take)
          : await ARPlayer.startRecorder(
              recordedTakeName(sequenceRef.current, take, 'm4a'),
              {
                AVFormatIDKeyIOS: AVEncodingOption.aac,
                AVNumberOfChannelsKeyIOS: IOS_CHANNELS,
                AVSampleRateKeyIOS: IOS_SAMPLE_RATE,
              },
              true,
            );
      if (!isRecorderPath(value)) throw new Error('Recorder did not start');
      if (!alive.current) {
        recorderOpen.current = true;
        await stopRecorder();
        await deletePath(value);
        return;
      }
      recorderOpen.current = true;
      openPath.current = value;
      setPhase('recording');
    } catch (error) {
      ARPlayer.removeRecordBackListener();
      throw error;
    }
  };

  const stopPreview = async () => {
    previewSession.current += 1;
    previewPaused.current = false;
    try {
      await ARPlayer.stopPlayer();
    } catch {
      return;
    } finally {
      ARPlayer.removePlayBackListener();
    }
  };

  const playTakeAt = async (index: number) => {
    const session = previewSession.current;
    const path = takes.current[index];
    if (!path) {
      if (session === previewSession.current) setPhase('paused');
      return;
    }
    ARPlayer.removePlayBackListener();
    ARPlayer.addPlayBackListener((event: PlayBackType) => {
      if (!event.isFinished || session !== previewSession.current) return;
      void (async () => {
        try {
          await ARPlayer.stopPlayer();
        } catch {
          return;
        }
        if (session !== previewSession.current) return;
        await playTakeAt(index + 1);
      })();
    });
    await ARPlayer.startPlayer(playbackUri(path, platform));
    if (session !== previewSession.current) {
      await ARPlayer.stopPlayer().catch(() => undefined);
      return;
    }
    previewPaused.current = false;
    setPhase('playing');
  };

  const finalizeOpenTake = async () => {
    if (!recorderOpen.current && !openPath.current) return;
    const value = await stopRecorder();
    elapsedBeforeTake.current += takePosition.current > 0 ? takePosition.current : 0;
    takePosition.current = 0;
    setRecordedMs(elapsedBeforeTake.current);
    const path = isRecorderPath(value) ? value : openPath.current;
    openPath.current = '';
    if (isRecorderPath(path)) takes.current.push(normalizeRecordedPath(path, platform));
  };

  const report = (error?: unknown) => {
    if (error) Sentry.captureException(error);
    Alert.alert(
      i18n.t('CONVERSATION.VOICE_NOTE.MICROPHONE_TITLE'),
      i18n.t('CONVERSATION.VOICE_NOTE.PREPARE_ERROR'),
    );
  };

  const fail = (error?: unknown) => {
    report(error);
    onDismissRef.current();
  };

  const bootRef = useRef<() => Promise<void>>(async () => undefined);
  bootRef.current = async () => {
    try {
      const permission = await requestVoiceNoteMicrophone();
      if (!alive.current) return;
      if (permission !== 'granted') {
        showVoiceNotePermissionAlert(permission);
        onDismissRef.current();
        return;
      }
      await beginTake(0);
      if (alive.current && recorderOpen.current) hapticRef.current?.();
    } catch (error) {
      if (!alive.current) return;
      ARPlayer.removeRecordBackListener();
      fail(error);
    }
  };

  useEffect(() => {
    alive.current = true;
    void bootRef.current();
    return () => {
      alive.current = false;
      previewSession.current += 1;
      ARPlayer.stopPlayer().catch(() => undefined);
      ARPlayer.removePlayBackListener();
      if (recorderOpen.current) {
        recorderOpen.current = false;
        ARPlayer.stopRecorder().catch(() => undefined);
        ARPlayer.removeRecordBackListener();
      }
    };
  }, []);

  const run = async (action: () => Promise<void>) => {
    if (gate.current || isSending) return;
    gate.current = true;
    try {
      await action();
    } finally {
      gate.current = false;
    }
  };

  const pauseRecording = async () => {
    if (phaseRef.current !== 'recording') return;
    await ARPlayer.pauseRecorder();
    setPhase('paused');
  };

  const resumeRecording = async () => {
    await stopPreview();
    if (recorderOpen.current) {
      await ARPlayer.resumeRecorder();
      setPhase('recording');
      return;
    }
    takeIndex.current += 1;
    await beginTake(takeIndex.current);
  };

  const togglePreview = async () => {
    if (phaseRef.current === 'playing') {
      await ARPlayer.pausePlayer();
      previewPaused.current = true;
      setPhase('paused');
      return;
    }
    if (previewPaused.current) {
      await ARPlayer.resumePlayer();
      previewPaused.current = false;
      setPhase('playing');
      return;
    }
    await finalizeOpenTake();
    await stopMessagePlayback().catch(() => undefined);
    if (takes.current.length === 0) return;
    await playTakeAt(0);
  };

  const createAudioFile = async (value: string): Promise<AttachmentFile> => {
    let finalPath = normalizeRecordedPath(value, platform);
    let extension: RecordedExtension =
      platform === 'android' ? (androidPlanRef.current?.extension ?? 'aac') : 'm4a';
    let type =
      platform === 'android' ? (androidPlanRef.current?.contentType ?? 'audio/aac') : audioFormat;

    if (platform === 'ios' && audioFormat === 'audio/wav') {
      finalPath = normalizeRecordedPath(await convertAacToWav(finalPath), 'ios');
      extension = 'wav';
      type = 'audio/wav';
    }

    const stats = await ReactNativeBlobUtil.fs.stat(finalPath);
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

  const cancelRecording = async () => {
    await stopPreview();
    const pending = [...takes.current];
    if (recorderOpen.current) {
      const value = await stopRecorder();
      if (isRecorderPath(value)) pending.push(value);
    }
    if (openPath.current) pending.push(openPath.current);
    openPath.current = '';
    takes.current = [];
    await Promise.all(pending.map(deletePath));
    onDismissRef.current();
  };

  const sendRecordedMessage = async () => {
    setIsSending(true);
    try {
      await stopPreview();
      await finalizeOpenTake();
      if (takes.current.length === 0) {
        fail();
        return;
      }
      const joined = await joinRecordedTakes([...takes.current], takeExtension());
      takes.current = [joined];
      const audioFile = await createAudioFile(joined);
      takes.current = [];
      dispatch(addNewCachePath(audioFile.originalPath ?? audioFile.uri));
      onDismissRef.current();
      onCompleteRef.current(audioFile);
    } catch (error) {
      if (takes.current.length === 0) fail(error);
      else report(error);
    } finally {
      if (alive.current) setIsSending(false);
    }
  };

  const finishHold = async (outcome: HoldOutcome) => {
    const resolved = resolveHoldOutcome(outcome, elapsedBeforeTake.current + takePosition.current);
    if (resolved === 'hint') {
      showToast({ message: i18n.t('CONVERSATION.VOICE_NOTE.HOLD_HINT') });
    }
    await run(resolved === 'send' ? sendRecordedMessage : cancelRecording);
  };

  useImperativeHandle(ref, () => ({ finishHold }));

  const canSend = phase !== 'starting' && !isSending;
  const sendColor = isPrivate ? 'bg-amber-700' : 'bg-[#70F250]';
  const sendStroke = isPrivate ? 'white' : '#0C0C0C';
  const glyph = captureGlyph(phase);
  const showPreview = showsPreviewControl(phase);

  return (
    <Animated.View
      exiting={SlideOutDown.mass(1).damping(18).stiffness(105)}
      entering={SlideInDown.mass(1).damping(18).stiffness(105)}
      accessibilityRole="none"
      accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.RECORDING')}
      style={tailwind.style('flex-row items-center gap-2', held ? '' : 'px-3')}>
      <View
        style={tailwind.style(
          'min-h-10 min-w-0 flex-1 flex-row items-center gap-2 rounded-[20px] border-[0.5px]',
          held ? 'px-3' : 'pl-1.5 pr-1',
          isPrivate ? 'bg-amber-100 border-amber-500' : 'bg-white border-blackA-A6',
        )}>
        {held ? null : (
          <Pressable
            onPress={() => void run(cancelRecording)}
            disabled={isSending}
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.CANCEL')}
            hitSlop={6}
            style={tailwind.style('h-9 w-9 items-center justify-center')}>
            <Icon icon={<Trash stroke={ruby} />} size={24} />
          </Pressable>
        )}
        <View style={tailwind.style('min-w-0 flex-1 flex-row items-center gap-2')}>
          {phase === 'starting' ? (
            <ActivityIndicator size="small" color={ink} />
          ) : (
            <RecordingDot pulsing={phase === 'recording'} />
          )}
          <Animated.Text
            style={[
              tailwind.style('min-w-11 text-sm font-inter-medium-24 text-gray-950'),
              { fontVariant: ['tabular-nums'] },
            ]}>
            {formatRecordingClock(recordedMs)}
          </Animated.Text>
          {showPreview && !held ? (
            <Pressable
              onPress={() => void run(togglePreview).catch(error => report(error))}
              disabled={isSending}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.PLAY')}
              hitSlop={6}
              style={tailwind.style('h-9 w-9 items-center justify-center')}>
              <Icon
                icon={
                  previewGlyph(phase) === 'pause' ? (
                    <PauseGlyph color={ink} />
                  ) : (
                    <PlayGlyph color={ink} />
                  )
                }
                size={CONTROL_ICON}
              />
            </Pressable>
          ) : null}
          {held && holdOffset ? (
            <SlideToCancel offset={holdOffset} />
          ) : (
            <RecordingWaveform levels={levels} />
          )}
        </View>
        {held ? null : (
          <Pressable
            onPress={() =>
              void run(glyph === 'pause' ? pauseRecording : resumeRecording).catch(error =>
                report(error),
              )
            }
            disabled={!captureEnabled(phase) || isSending}
            accessibilityRole="button"
            accessibilityLabel={i18n.t(
              glyph === 'pause'
                ? 'CONVERSATION.VOICE_NOTE.PAUSE'
                : 'CONVERSATION.VOICE_NOTE.RESUME',
            )}
            hitSlop={6}
            style={tailwind.style('h-9 w-9 items-center justify-center')}>
            <Icon
              icon={
                glyph === 'pause' ? (
                  <PauseGlyph color={ink} />
                ) : (
                  <VoiceNote stroke={ink} strokeOpacity="1" />
                )
              }
              size={CONTROL_ICON}
            />
          </Pressable>
        )}
      </View>
      {held ? null : (
        <Pressable
          disabled={!canSend}
          onPress={() => void run(sendRecordedMessage)}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.VOICE_NOTE.SEND')}
          accessibilityState={{ disabled: !canSend, busy: isSending }}
          hitSlop={6}
          style={tailwind.style('h-10 w-10 items-center justify-center')}>
          <Animated.View
            style={tailwind.style(
              'h-10 w-10 items-center justify-center rounded-full',
              canSend ? sendColor : 'bg-gray-300',
            )}>
            <Icon
              icon={<SendIcon strokeWidth={2.4} stroke={canSend ? sendStroke : '#0C0C0C'} />}
              size={20}
            />
          </Animated.View>
        </Pressable>
      )}
    </Animated.View>
  );
};
