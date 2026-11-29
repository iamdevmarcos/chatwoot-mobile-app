import React from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

const pattern = require('@/assets/images/mensageria-ia-veiculos-v4.png');

export const CHAT_PAPER = '#F5F1EB';

const TILE = 560;
const PATTERN_OPACITY = 0.05;

export function ChatWallpaper() {
  const { width, height } = useWindowDimensions();
  const columns = Math.max(1, Math.ceil(width / TILE));
  const rows = Math.max(1, Math.ceil(height / TILE));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.paper]}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: columns }, (_, column) => (
            <Image key={column} source={pattern} resizeMode="stretch" style={styles.tile} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: CHAT_PAPER,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  tile: {
    width: TILE,
    height: TILE,
    opacity: PATTERN_OPACITY,
  },
});
