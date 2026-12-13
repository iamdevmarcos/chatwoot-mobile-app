import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useTailwind } from '@/theme/useTailwind';

const WARNING = '#C4841D';

const letter = (name: string) => {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
};

export function AccountMark({
  name,
  image,
  expired,
  size,
  fill,
  ink,
  ring,
}: {
  name: string;
  image?: string;
  expired?: boolean;
  size: number;
  fill?: string;
  ink?: string;
  ring?: string;
}) {
  const tailwind = useTailwind();
  const source = image?.trim();
  const fillColor = fill ?? (tailwind.color('bg-gray-100') as string);
  const inkColor = ink ?? (tailwind.color('text-gray-950') as string);
  const ringColor = ring ?? (tailwind.color('bg-white') as string);
  const dot = Math.max(8, Math.round(size * 0.32));

  return (
    <View style={{ width: size, height: size }}>
      {source ? (
        <Image
          source={{ uri: source }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: fillColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text
            style={{
              color: inkColor,
              fontFamily: 'Inter-500-24',
              fontSize: Math.max(12, Math.round(size * 0.42)),
            }}>
            {letter(name)}
          </Text>
        </View>
      )}
      {expired ? (
        <View
          style={{
            position: 'absolute',
            top: -1,
            right: -1,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: WARNING,
            borderWidth: 2,
            borderColor: ringColor,
          }}
        />
      ) : null}
    </View>
  );
}
