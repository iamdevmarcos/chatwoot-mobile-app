import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';

import type { RecentPhoto } from './cameraAsset';
import type { PhotosAccess } from './useCaptureAccess';

const THUMB_SIZE = 72;
const THUMB_RADIUS = 12;
const THUMB_GAP = 6;
const EDGE_INSET = 16;
const LOAD_MORE_THRESHOLD = 1;
const WHITE = '#FFFFFF';

type RecentPhotosStripProps = {
  access: PhotosAccess;
  photos: RecentPhoto[];
  preparingId: string | null;
  disabled: boolean;
  onPick: (photo: RecentPhoto) => void;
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

export const RecentPhotosStrip = ({
  access,
  photos,
  preparingId,
  disabled,
  onPick,
  onLoadMore,
  onAllow,
  onChooseMore,
}: RecentPhotosStripProps) => {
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
      data={photos}
      keyExtractor={photo => photo.id}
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
          accessibilityLabel={i18n.t('CAMERA_CAPTURE.RECENT_PHOTO', { position: index + 1 })}
          disabled={disabled}
          onPress={() => onPick(item)}
          style={styles.thumb}>
          <Image
            source={{ uri: item.uri }}
            recyclingKey={item.id}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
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
