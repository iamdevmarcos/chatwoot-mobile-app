import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useSharedValue } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import {
  selectCurrentPlayingAudioSrc,
  selectPlaybackSpeed,
  setCurrentPlayingAudioSrc,
  setPlaybackSpeed,
} from '@/store/conversation/audioPlayerSlice';

import { IconProps } from '@/types';
import { Icon } from '@/components-next/common';
import { VoiceWaveform } from './VoiceWaveform';
import { FileErrorIcon } from '@/svg-icons';
import i18n from '@/i18n';
import { Spinner } from '@/components-next/spinner';
import {
  AudioStatus,
  knownAudioDuration,
  loadAudioDuration,
  nextPlaybackSpeed,
  pausePlayer,
  resumePlayer,
  seekTo,
  setPlayerSpeed,
  startPlayer,
  stopPlayerFor,
  type Callback,
} from '../audio-recorder';
import * as Sentry from '@sentry/react-native';
import { useDispatch } from 'react-redux';
import { useAppSelector } from '@/hooks';
import { preparePlayableAudio } from '@/utils/audioConverter';
import { iosNeedsConversion } from '@/utils/audioSource';
import { audioControlTheme } from './audioBubbleTheme';

const SEEK_APPLY_TOLERANCE_MS = 350;
const SEEK_GUARD_MS = 800;

// eslint-disable-next-line react/display-name
export const PlayIcon = React.memo(({ fill, fillOpacity }: IconProps) => {
  return (
    <Svg width="10" height="13" viewBox="0 0 10 13" fill="none">
      <Path d="M0 13V0L10 6.80952L0 13Z" fill={fill} fillOpacity={fillOpacity} />
    </Svg>
  );
});
// eslint-disable-next-line react/display-name
export const PauseIcon = React.memo(({ fill, fillOpacity }: IconProps) => {
  return (
    <Svg width="10" height="12" viewBox="0 0 10 12" fill="none">
      <Rect width="3" height="12" fill={fill} fillOpacity={fillOpacity} />
      <Rect x="7" width="3" height="12" fill={fill} fillOpacity={fillOpacity} />
    </Svg>
  );
});

type AudioBubbleProps = {
  audioSrc: string;
  contentType?: string | null;
  extension?: string | null;
  variant: string;
};

type AudioPlayerProps = AudioBubbleProps;

// eslint-disable-next-line react/display-name
export const AudioBubblePlayer = React.memo((props: AudioPlayerProps) => {
  const tailwind = useTailwind();
  const { audioSrc, contentType, extension, variant } = props;
  const controls = audioControlTheme(variant, tailwind.isDark);
  const iconColor = controls.iconColor;

  const [isSoundLoading, setIsSoundLoading] = useState(false);
  const [isAudioPlaying, setAudioPlaying] = useState(false);
  const [convertedAudioSrc, setConvertedAudioSrc] = useState(audioSrc);
  const [hasPlaybackFailed, setHasPlaybackFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const dispatch = useDispatch();
  const currentPlayingAudioSrc = useAppSelector(selectCurrentPlayingAudioSrc);

  const playbackSpeed = useAppSelector(selectPlaybackSpeed);

  const currentPosition = useSharedValue(0);
  const totalDuration = useSharedValue(knownAudioDuration(audioSrc));
  const pendingSeek = React.useRef<number | null>(null);
  const holdProgress = React.useRef(false);
  const seekGuard = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const resumeAfterScrub = React.useRef(false);

  const clearSeekGuard = useCallback(() => {
    if (seekGuard.current) clearTimeout(seekGuard.current);
    seekGuard.current = null;
  }, []);

  const armSeekGuard = useCallback(
    (position: number) => {
      pendingSeek.current = position;
      holdProgress.current = true;
      clearSeekGuard();
      seekGuard.current = setTimeout(() => {
        if (pendingSeek.current === position) {
          pendingSeek.current = null;
          holdProgress.current = false;
        }
      }, SEEK_GUARD_MS);
    },
    [clearSeekGuard],
  );

  const audioPlayBackStatus = useCallback<Callback>(
    ({ status, data: playBackData }) => {
      if (status === AudioStatus.STOPPED) {
        pendingSeek.current = null;
        holdProgress.current = false;
      }
      if (status === AudioStatus.PAUSED && playBackData) setAudioPlaying(false);
      if (!playBackData) return;
      const target = pendingSeek.current;
      const waitingForSeek =
        holdProgress.current &&
        (target === null ||
          Math.abs(playBackData.currentPosition - target) > SEEK_APPLY_TOLERANCE_MS);
      if (waitingForSeek) {
        totalDuration.value = playBackData.duration;
        return;
      }
      pendingSeek.current = null;
      holdProgress.current = false;
      currentPosition.value = playBackData.currentPosition;
      totalDuration.value = playBackData.duration;
      if (status === AudioStatus.STOPPED) {
        currentPosition.value = 0;
        setAudioPlaying(false);
        dispatch(setCurrentPlayingAudioSrc(''));
      }
    },
    [currentPosition, totalDuration, dispatch],
  );

  useEffect(() => {
    let active = true;

    const source = { dataUrl: audioSrc, contentType, extension };

    const prepareAudio = async () => {
      // Every run starts from the incoming source with no loading or failure state.
      setIsSoundLoading(false);
      setHasPlaybackFailed(false);
      setConvertedAudioSrc(audioSrc);
      // Sources the metadata marks as natively playable skip the download.
      // Ogg/WebM and unidentified sources go through preparePlayableAudio.
      if (Platform.OS !== 'ios' || iosNeedsConversion(source) === false) {
        return;
      }
      setIsSoundLoading(true);
      try {
        const playableSrc = await preparePlayableAudio(source);
        if (active) {
          setConvertedAudioSrc(playableSrc);
        }
      } catch {
        // preparePlayableAudio reports to Sentry already.
        if (active) {
          setHasPlaybackFailed(true);
        }
      } finally {
        if (active) {
          setIsSoundLoading(false);
        }
      }
    };
    prepareAudio();

    return () => {
      active = false;
    };
  }, [audioSrc, contentType, extension, retryCount]);

  useEffect(() => {
    let active = true;
    totalDuration.value = knownAudioDuration(convertedAudioSrc);
    void loadAudioDuration(convertedAudioSrc).then(duration => {
      if (active && duration > 0) totalDuration.value = duration;
    });
    return () => {
      active = false;
    };
  }, [convertedAudioSrc, totalDuration]);

  const reportFailure = useCallback((error: unknown) => {
    Sentry.captureException(error);
    setAudioPlaying(false);
    setHasPlaybackFailed(true);
  }, []);

  const beginPlayback = useCallback(
    async (from = 0) => {
      setIsSoundLoading(true);
      try {
        await setPlayerSpeed(playbackSpeed);
        const started = await startPlayer(convertedAudioSrc, audioPlayBackStatus, from);
        if (!started) return;
        setAudioPlaying(true);
        dispatch(setCurrentPlayingAudioSrc(convertedAudioSrc));
      } catch (error) {
        reportFailure(error);
      } finally {
        setIsSoundLoading(false);
      }
    },
    [audioPlayBackStatus, convertedAudioSrc, dispatch, playbackSpeed, reportFailure],
  );

  const changeSpeed = useCallback(() => {
    const next = nextPlaybackSpeed(playbackSpeed);
    dispatch(setPlaybackSpeed(next));
    void setPlayerSpeed(next);
  }, [dispatch, playbackSpeed]);

  const togglePlayback = useCallback(() => {
    if (convertedAudioSrc === currentPlayingAudioSrc) {
      if (isAudioPlaying) {
        pausePlayer().catch(reportFailure);
      } else {
        resumePlayer().catch(reportFailure);
      }
      setAudioPlaying(!isAudioPlaying);
    } else {
      void beginPlayback();
    }
  }, [convertedAudioSrc, currentPlayingAudioSrc, isAudioPlaying, beginPlayback, reportFailure]);

  const beginScrub = useCallback(() => {
    holdProgress.current = true;
    resumeAfterScrub.current = currentPlayingAudioSrc === convertedAudioSrc && isAudioPlaying;
    if (resumeAfterScrub.current) {
      pausePlayer().catch(reportFailure);
    }
  }, [convertedAudioSrc, currentPlayingAudioSrc, isAudioPlaying, reportFailure]);

  const cancelScrub = useCallback(() => {
    if (pendingSeek.current !== null) return;
    holdProgress.current = false;
  }, []);

  const manualSeekTo = useCallback(
    async (manualSeekPosition: number) => {
      if (!Number.isFinite(manualSeekPosition) || manualSeekPosition < 0) return;
      const resume = resumeAfterScrub.current;
      resumeAfterScrub.current = false;
      armSeekGuard(manualSeekPosition);
      currentPosition.value = manualSeekPosition;
      const isThisClip = currentPlayingAudioSrc === convertedAudioSrc;
      if (isThisClip) {
        const moved = await seekTo(manualSeekPosition);
        if (moved) {
          if (resume) {
            await resumePlayer();
            setAudioPlaying(true);
          }
          return;
        }
      }
      await beginPlayback(manualSeekPosition);
    },
    [armSeekGuard, beginPlayback, convertedAudioSrc, currentPlayingAudioSrc, currentPosition],
  );

  const isCurrentAudioSrcPlaying = useMemo(
    () => currentPlayingAudioSrc === convertedAudioSrc && isAudioPlaying,
    [convertedAudioSrc, currentPlayingAudioSrc, isAudioPlaying],
  );

  useEffect(() => {
    if (currentPlayingAudioSrc && currentPlayingAudioSrc !== convertedAudioSrc) {
      currentPosition.value = 0;
    }
  }, [currentPlayingAudioSrc, convertedAudioSrc, currentPosition]);

  useEffect(() => {
    return () => {
      clearSeekGuard();
      void stopPlayerFor(convertedAudioSrc).then(stopped => {
        if (!stopped) return;
        setAudioPlaying(false);
        dispatch(setCurrentPlayingAudioSrc(''));
      });
    };
  }, [clearSeekGuard, convertedAudioSrc, dispatch]);

  const waveformProps = useMemo(
    () => ({
      seed: audioSrc,
      idleColor: controls.waveIdle,
      playedColor: controls.wavePlayed,
      timeClass: controls.timeClass,
      manualSeekTo,
      onScrubStart: beginScrub,
      onScrubCancel: cancelScrub,
      currentPosition,
      totalDuration,
      accessibilityLabel: i18n.t('CONVERSATION.ATTACHMENTS.audio.SEEK'),
    }),
    [audioSrc, controls, manualSeekTo, beginScrub, cancelScrub, currentPosition, totalDuration],
  );

  if (hasPlaybackFailed) {
    const failureColor = controls.failureColor;
    // Tapping the failure row runs the preparation again.
    return (
      <Pressable
        hitSlop={10}
        onPress={() => setRetryCount(count => count + 1)}
        style={tailwind.style('w-full flex flex-row items-center gap-1 flex-1')}>
        <Icon icon={<FileErrorIcon fill={tailwind.color(failureColor)} />} size={16} />
        <Animated.Text style={tailwind.style(`text-cxs font-inter-420-20 ${failureColor}`)}>
          {i18n.t('CONVERSATION.AUDIO_NOT_AVAILABLE')}
        </Animated.Text>
      </Pressable>
    );
  }

  return (
    <View style={tailwind.style('min-w-[220px] w-full flex flex-row items-center flex-1')}>
      <Pressable
        disabled={isSoundLoading}
        hitSlop={10}
        onPress={togglePlayback}
        style={tailwind.style(
          'h-9 w-9 rounded-full items-center justify-center',
          controls.buttonClass,
        )}>
        {isSoundLoading ? (
          <Animated.View>
            <Spinner size={14} stroke={iconColor} />
          </Animated.View>
        ) : isCurrentAudioSrcPlaying ? (
          <Animated.View entering={FadeIn} exiting={FadeOut}>
            <Icon icon={<PauseIcon fillOpacity="1" fill={iconColor} />} size={12} />
          </Animated.View>
        ) : (
          <Animated.View style={tailwind.style('pl-0.5')} entering={FadeIn} exiting={FadeOut}>
            <PlayIcon fillOpacity="1" fill={iconColor} />
          </Animated.View>
        )}
      </Pressable>
      <VoiceWaveform {...waveformProps} />
      {currentPlayingAudioSrc === convertedAudioSrc ? (
        <Pressable
          testID="audio-speed"
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.ATTACHMENTS.audio.SPEED', {
            speed: playbackSpeed,
          })}
          hitSlop={10}
          onPress={changeSpeed}
          style={tailwind.style(
            'ml-2 h-6 min-w-[40px] px-1.5 rounded-full items-center justify-center',
            controls.buttonClass,
          )}>
          <Text style={[tailwind.style('text-xs font-inter-semibold-20'), { color: iconColor }]}>
            {`${playbackSpeed}x`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
});

// eslint-disable-next-line react/display-name
export const AudioBubble = React.memo<AudioBubbleProps>(props => {
  const tailwind = useTailwind();
  return (
    <Animated.View style={tailwind.style('w-full flex flex-row items-center')}>
      <AudioBubblePlayer {...props} />
    </Animated.View>
  );
});
