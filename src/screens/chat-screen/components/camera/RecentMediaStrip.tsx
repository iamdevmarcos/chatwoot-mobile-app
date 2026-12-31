import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import { formatVoiceClock } from '../message-components/voiceWaveformModel';
import type { RecentMedia } from './cameraAsset';
import { VideoIcon } from './cameraIcons';
import type { PhotosAccess } from './useCaptureAccess';

const THUMB_SIZE = 72;
const THUMB_RADIUS = 12;
const THUMB_GAP = 6;
const EDGE_INSET = 16;
const LOAD_MORE_THRESHOLD = 1;
const WHITE = '#FFFFFF';
const VIDEO_ICON_SIZE = 12;
const MS_PER_SECOND = 1000;

function videoClock(seconds: number) {
  return formatVoiceClock(Math.max(1, Math.round(seconds)) * MS_PER_SECOND);
}

function thumbLabel({ mediaType, duration }: RecentMedia, position: number) {
  if (mediaType !== 'video') return i18n.t('CAMERA_CAPTURE.RECENT_PHOTO', { position });
  return i18n.t('CAMERA_CAPTURE.RECENT_VIDEO', { position, duration: videoClock(duration) });
}

type RecentMediaStripProps = {
  access: PhotosAccess;
  media: RecentMedia[];
  preparingId: string | null;
  disabled: boolean;
  onPick: (item: RecentMedia) => void;
  onLoadMore: () => void;
  onAllow: () => void;
  onChooseMore: () => void;
};

const StripAction = ({
  label,
  testID,
  onPress,
}: {
  label: string;
  testID: string;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Text style={[tailwind.style('text-sm font-inter-medium-24 text-center'), styles.label]}>
        {label}
      </Text>
    </Pressable>
  );
};

const VideoLength = ({ seconds }: { seconds: number }) => {
  const tailwind = useTailwind();
  return (
    <View pointerEvents="none" style={styles.videoLength}>
      <VideoIcon size={VIDEO_ICON_SIZE} />
      <Text
        testID="camera-video-length"
        style={[tailwind.style('text-[11px] font-inter-semibold-20'), styles.label]}>
        {videoClock(seconds)}
      </Text>
    </View>
  );
};

export const RecentMediaStrip = ({
  access,
  media,
  preparingId,
  disabled,
  onPick,
  onLoadMore,
  onAllow,
  onChooseMore,
}: RecentMediaStripProps) => {
  if (access === 'checking') return <View style={styles.strip} />;

  if (access === 'denied') {
    return (
      <View style={[styles.strip, styles.centered]}>
        <StripAction
          testID="camera-allow-photos"
          label={i18n.t('CAMERA_CAPTURE.SHOW_RECENT')}
          onPress={onAllow}
        />
      </View>
    );
  }

  return (
    <FlatList
      testID="camera-recent-photos"
      horizontal
      style={styles.strip}
      contentContainerStyle={styles.content}
      showsHorizontalScrollIndicator={false}
      data={media}
      keyExtractor={item => item.id}
      onEndReached={onLoadMore}
      onEndReachedThreshold={LOAD_MORE_THRESHOLD}
      ListFooterComponent={
        access === 'limited' ? (
          <StripAction
            testID="camera-choose-more"
            label={i18n.t('CAMERA_CAPTURE.CHOOSE_MORE')}
            onPress={onChooseMore}
          />
        ) : null
      }
      renderItem={({ item, index }) => (
        <Pressable
          testID={`camera-recent-${item.id}`}
          accessibilityRole="imagebutton"
          accessibilityLabel={thumbLabel(item, index + 1)}
          disabled={disabled}
          onPress={() => onPick(item)}
          style={styles.thumb}>
          <Image
            source={{ uri: item.uri }}
            recyclingKey={item.id}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
          {item.mediaType === 'video' ? <VideoLength seconds={item.duration} /> : null}
          {preparingId === item.id ? (
            <View style={[StyleSheet.absoluteFill, styles.preparing]}>
              <ActivityIndicator color={WHITE} />
            </View>
          ) : null}
        </Pressable>
      )}
    />
  );
};

const styles = StyleSheet.create({
  strip: { height: THUMB_SIZE, flexGrow: 0 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  content: { alignItems: 'center', paddingHorizontal: EDGE_INSET, gap: THUMB_GAP },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_RADIUS,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  videoLength: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    height: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  preparing: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  action: {
    minHeight: 44,
    alignSelf: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  label: { color: WHITE },
});
