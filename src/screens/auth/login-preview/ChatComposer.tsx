import React, { useEffect } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';

import { useScaleAnimation } from '@/utils';

import { CameraGlyph, MicGlyph, PlusGlyph, SendGlyph } from './glyphs';

const NEON = '#70F250';
const INK = '#0C0C0C';
const FIELD = '#FFFFFF';
const ICON = '#5C5C5C';
const ACTION_SIZE = 46;
const GAP = 6;
const SWAP_MS = 200;

interface ChatComposerProps {
  value: string;
  reduceMotion: boolean;
  bottomInset: number;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onMic: () => void;
}

function ScalePressable({
  label,
  onPress,
  size,
  backgroundColor,
  children,
}: {
  label: string;
  onPress?: () => void;
  size: number;
  backgroundColor: string;
  children: React.ReactNode;
}) {
  const { handlers, animatedStyle } = useScaleAnimation({
    type: 'timing',
    value: 0.97,
    config: { duration: 120 },
  });

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        {...handlers}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function ChatComposer({
  value,
  reduceMotion,
  bottomInset,
  onChangeText,
  onSend,
  onMic,
}: ChatComposerProps) {
  const hasText = value.trim().length > 0;
  const sendProgress = useSharedValue(hasText ? 1 : 0);
  const cameraProgress = useSharedValue(hasText ? 0 : 1);
  const { progress: keyboardProgress } = useReanimatedKeyboardAnimation();

  useEffect(() => {
    const duration = reduceMotion ? 0 : SWAP_MS;
    sendProgress.value = withTiming(hasText ? 1 : 0, { duration });
    cameraProgress.value = withTiming(hasText ? 0 : 1, { duration });
  }, [cameraProgress, hasText, reduceMotion, sendProgress]);

  const micStyle = useAnimatedStyle(() => ({
    opacity: 1 - sendProgress.value,
    transform: [{ scale: reduceMotion ? 1 : 0.86 + (1 - sendProgress.value) * 0.14 }],
  }));
  const sendStyle = useAnimatedStyle(() => ({
    opacity: sendProgress.value,
    transform: [{ scale: reduceMotion ? 1 : 0.86 + sendProgress.value * 0.14 }],
  }));
  const cameraSlotStyle = useAnimatedStyle(() => ({
    width: (ACTION_SIZE + GAP) * cameraProgress.value,
    opacity: cameraProgress.value,
  }));
  const barStyle = useAnimatedStyle(() => ({
    paddingBottom: 8 + bottomInset * (1 - keyboardProgress.value),
  }));

  return (
    <Animated.View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-end',
          paddingHorizontal: 8,
          paddingTop: 6,
        },
        barStyle,
      ]}>
      <ScalePressable label="Anexar" size={ACTION_SIZE} backgroundColor={FIELD}>
        <PlusGlyph color={INK} />
      </ScalePressable>
      <View
        style={{
          flex: 1,
          minHeight: ACTION_SIZE,
          marginLeft: GAP,
          borderRadius: 24,
          backgroundColor: FIELD,
          justifyContent: 'center',
          paddingHorizontal: 16,
        }}>
        <TextInput
          autoFocus
          value={value}
          onChangeText={onChangeText}
          placeholder=""
          style={{
            fontSize: 17,
            lineHeight: 22,
            color: INK,
            paddingVertical: 10,
            fontFamily: 'Inter-400-20',
          }}
        />
      </View>
      <Animated.View style={[{ height: ACTION_SIZE, overflow: 'hidden' }, cameraSlotStyle]}>
        <View style={{ width: ACTION_SIZE, height: ACTION_SIZE, marginLeft: GAP }}>
          <ScalePressable label="Câmera" size={ACTION_SIZE} backgroundColor={FIELD}>
            <CameraGlyph color={ICON} size={22} />
          </ScalePressable>
        </View>
      </Animated.View>
      <View style={{ width: ACTION_SIZE, height: ACTION_SIZE, marginLeft: GAP }}>
        <Animated.View
          pointerEvents={hasText ? 'none' : 'auto'}
          style={[{ position: 'absolute', top: 0, left: 0 }, micStyle]}>
          <ScalePressable
            label="Gravar áudio"
            onPress={onMic}
            size={ACTION_SIZE}
            backgroundColor={NEON}>
            <MicGlyph color={INK} />
          </ScalePressable>
        </Animated.View>
        <Animated.View
          pointerEvents={hasText ? 'auto' : 'none'}
          style={[{ position: 'absolute', top: 0, left: 0 }, sendStyle]}>
          <ScalePressable label="Enviar" onPress={onSend} size={ACTION_SIZE} backgroundColor={NEON}>
            <SendGlyph color={INK} />
          </ScalePressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
