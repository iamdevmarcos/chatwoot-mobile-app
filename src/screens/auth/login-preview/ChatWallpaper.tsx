import React from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';

const pattern = require('@/assets/images/mensageria-ia-veiculos-v4.png');

export const CHAT_PAPER = '#F5F1EB';
export const CHAT_PAPER_DARK = '#000000';

const TILE = 560;
const PATTERN_OPACITY = 0.05;
const PATTERN_OPACITY_DARK = 0.30;

export function chatPaperColor(isDark: boolean) {
  return isDark ? CHAT_PAPER_DARK : CHAT_PAPER;
}

type ChatWallpaperProps = {
  forceLight?: boolean;
};

export function ChatWallpaper({ forceLight = false }: ChatWallpaperProps) {
  const isDark = useTailwind().isDark && !forceLight;
  const { width, height } = useWindowDimensions();
  const columns = Math.max(1, Math.ceil(width / TILE));
  const rows = Math.max(1, Math.ceil(height / TILE));

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: chatPaperColor(isDark), overflow: 'hidden' },
      ]}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: columns }, (_, column) => (
            <Image
              key={column}
              source={pattern}
              resizeMode="stretch"
              style={[styles.tile, { opacity: isDark ? PATTERN_OPACITY_DARK : PATTERN_OPACITY }]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  tile: {
    width: TILE,
    height: TILE,
  },
});
