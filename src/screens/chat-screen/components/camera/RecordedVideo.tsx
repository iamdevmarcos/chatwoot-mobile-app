import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

export const RecordedVideo = ({ uri, style }: { uri: string; style: StyleProp<ViewStyle> }) => {
  const player = useVideoPlayer({ uri }, instance => {
    instance.loop = true;
    instance.play();
  });
  return (
    <VideoView
      testID="camera-review-video"
      player={player}
      contentFit="contain"
      nativeControls={false}
      style={style}
    />
  );
};
