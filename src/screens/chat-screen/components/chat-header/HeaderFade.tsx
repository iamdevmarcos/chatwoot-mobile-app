import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { chatPaperColor } from '@/screens/auth/login-preview/ChatWallpaper';
import { useTailwind } from '@/theme/useTailwind';

const FADE_OVERHANG = 16;

export const HeaderFade = ({ height }: { height: number }) => {
  const paper = chatPaperColor(useTailwind().isDark);
  const total = height + FADE_OVERHANG;
  return (
    <View pointerEvents="none" style={[styles.container, { height: total }]}>
      <Svg width="100%" height={total}>
        <Defs>
          <LinearGradient id="chatHeaderFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={paper} stopOpacity={1} />
            <Stop offset="0.4" stopColor={paper} stopOpacity={0.9} />
            <Stop offset="1" stopColor={paper} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={total} fill="url(#chatHeaderFade)" />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0 },
});
