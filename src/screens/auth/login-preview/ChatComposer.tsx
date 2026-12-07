import React, { useEffect } from 'react';
import { Pressable, TextInput, View, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  type AnimatedStyle,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';

import { useScaleAnimation } from '@/utils';

import { AttachAction, AttachMenu } from './AttachMenu';
import {
  CAMERA_SLOT_TIMING,
  COMPOSER_PRESS_SPRING,
  COMPOSER_SPRING,
  COMPOSER_SWAP_SPRING,
  MENU_MAX_HEIGHT,
} from './composerMotion';
import { CameraGlyph, MicGlyph, NoteGlyph, PlusGlyph, SendGlyph } from './glyphs';

import { COLOR_BRAND } from '@/theme/brandColors';
const INK = '#0C0C0C';
const FIELD = '#FFFFFF';
const ICON = '#5C5C5C';
const MIST = '#EEEEEE';
const WARNING_STRONG = '#B35400';
const WARNING_TINT = 'rgba(255, 122, 0, 0.16)';
const ACTION_SIZE = 46;
const GAP = 6;
const NOTE_DOT = 8;

interface ChatComposerProps {
  value: string;
  reduceMotion: boolean;
  bottomInset: number;
  menuOpen: boolean;
  privateNote: boolean;
  signatureOn: boolean;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onMic: () => void;
  onCamera: () => void;
  onToggleMenu: () => void;
  onTogglePrivateNote: () => void;
  onSelectAttach: (action: AttachAction) => void;
}

function ComposerIconButton({
  label,
  onPress,
  size,
  shellStyle,
  fill,
  selected,
  children,
}: {
  label: string;
  onPress?: () => void;
  size: number;
  shellStyle?: AnimatedStyle<ViewStyle>;
  fill?: string;
  selected?: boolean;
  children: React.ReactNode;
}) {
  const { handlers, animatedStyle } = useScaleAnimation({
    type: 'spring',
    value: 0.96,
    config: COMPOSER_PRESS_SPRING,
  });

  return (
    <Animated.View style={animatedStyle}>
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            alignItems: 'center',
            justifyContent: 'center',
          },
          fill ? { backgroundColor: fill } : null,
          shellStyle,
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ selected }}
          onPress={onPress}
          {...handlers}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {children}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

function animateSpring(target: number, reduceMotion: boolean) {
  if (reduceMotion) return target;
  return withSpring(target, COMPOSER_SPRING);
}

export function ChatComposer({
  value,
  reduceMotion,
  bottomInset,
  menuOpen,
  privateNote,
  signatureOn,
  onChangeText,
  onSend,
  onMic,
  onCamera,
  onToggleMenu,
  onTogglePrivateNote,
  onSelectAttach,
}: ChatComposerProps) {
  const hasText = value.trim().length > 0;
  const sendProgress = useSharedValue(hasText ? 1 : 0);
  const cameraProgress = useSharedValue(hasText ? 0 : 1);
  const menuProgress = useSharedValue(menuOpen ? 1 : 0);
  const noteProgress = useSharedValue(privateNote ? 1 : 0);
  const { progress: keyboardProgress } = useReanimatedKeyboardAnimation();

  useEffect(() => {
    const next = hasText ? 1 : 0;
    sendProgress.value = reduceMotion ? next : withSpring(next, COMPOSER_SWAP_SPRING);
    const camera = 1 - next;
    cameraProgress.value = reduceMotion ? camera : withTiming(camera, CAMERA_SLOT_TIMING);
  }, [cameraProgress, hasText, reduceMotion, sendProgress]);

  useEffect(() => {
    menuProgress.value = animateSpring(menuOpen ? 1 : 0, reduceMotion);
  }, [menuOpen, menuProgress, reduceMotion]);

  useEffect(() => {
    noteProgress.value = animateSpring(privateNote ? 1 : 0, reduceMotion);
  }, [noteProgress, privateNote, reduceMotion]);

  const micStyle = useAnimatedStyle(() => ({
    opacity: 1 - sendProgress.value,
    transform: [{ scale: 0.9 + (1 - sendProgress.value) * 0.1 }],
  }));
  const sendStyle = useAnimatedStyle(() => ({
    opacity: sendProgress.value,
    transform: [{ scale: 0.9 + sendProgress.value * 0.1 }],
  }));
  const cameraSlotStyle = useAnimatedStyle(() => {
    const progress = cameraProgress.value;
    return {
      width:
        (ACTION_SIZE + GAP) * interpolate(progress, [0, 0.72, 1], [0, 1, 1], Extrapolation.CLAMP),
      opacity: interpolate(progress, [0, 0.72, 1], [0, 0, 1], Extrapolation.CLAMP),
    };
  });
  const barStyle = useAnimatedStyle(() => ({
    paddingBottom: 8 + bottomInset * (1 - keyboardProgress.value),
  }));
  const menuShellStyle = useAnimatedStyle(() => ({
    maxHeight: interpolate(menuProgress.value, [0, 1], [0, MENU_MAX_HEIGHT], Extrapolation.CLAMP),
    marginBottom: interpolate(menuProgress.value, [0, 1], [0, 8], Extrapolation.CLAMP),
    opacity: menuProgress.value,
    transform: [
      {
        translateY: interpolate(menuProgress.value, [0, 1], [-10, 0], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(menuProgress.value, [0, 1], [0.96, 1], Extrapolation.CLAMP),
      },
    ],
  }));
  const plusStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(menuProgress.value, [0, 1], [0, 45], Extrapolation.CLAMP)}deg`,
      },
    ],
  }));
  const fieldStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(noteProgress.value, [0, 1], [FIELD, WARNING_TINT]),
  }));
  const noteDotStyle = useAnimatedStyle(() => ({
    opacity: noteProgress.value,
    transform: [{ scale: 0.6 + noteProgress.value * 0.4 }],
  }));
  const attachBtnStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(menuProgress.value, [0, 1], [FIELD, MIST]),
  }));
  const noteBtnStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(noteProgress.value, [0, 1], [FIELD, WARNING_TINT]),
  }));

  return (
    <Animated.View style={[{ paddingTop: 6 }, barStyle]}>
      <Animated.View
        style={[{ overflow: 'hidden' }, menuShellStyle]}
        pointerEvents={menuOpen ? 'auto' : 'none'}>
        <AttachMenu signatureOn={signatureOn} onSelect={onSelectAttach} />
      </Animated.View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          paddingHorizontal: 8,
        }}>
        <ComposerIconButton
          label="Anexar"
          onPress={onToggleMenu}
          size={ACTION_SIZE}
          shellStyle={attachBtnStyle}>
          <Animated.View style={plusStyle}>
            <PlusGlyph color={INK} />
          </Animated.View>
        </ComposerIconButton>
        <View style={{ width: GAP }} />
        <ComposerIconButton
          label="Mensagem privada"
          onPress={onTogglePrivateNote}
          size={ACTION_SIZE}
          selected={privateNote}
          shellStyle={noteBtnStyle}>
          <NoteGlyph color={privateNote ? WARNING_STRONG : INK} />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 8,
                right: 8,
                width: NOTE_DOT,
                height: NOTE_DOT,
                borderRadius: NOTE_DOT / 2,
                backgroundColor: WARNING_STRONG,
                borderWidth: 1.5,
                borderColor: FIELD,
              },
              noteDotStyle,
            ]}
          />
        </ComposerIconButton>
        <Animated.View
          style={[
            {
              flex: 1,
              minHeight: ACTION_SIZE,
              marginLeft: GAP,
              borderRadius: 24,
              justifyContent: 'center',
              paddingHorizontal: 16,
            },
            fieldStyle,
          ]}>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={privateNote ? 'Não chega ao contato' : ''}
            placeholderTextColor={privateNote ? WARNING_STRONG : ICON}
            style={{
              fontSize: 17,
              lineHeight: 22,
              color: INK,
              paddingVertical: 10,
              fontFamily: 'Inter-400-20',
            }}
          />
        </Animated.View>
        <Animated.View
          pointerEvents={hasText ? 'none' : 'auto'}
          style={[
            {
              height: ACTION_SIZE,
              overflow: 'hidden',
              flexDirection: 'row',
              justifyContent: 'flex-end',
            },
            cameraSlotStyle,
          ]}>
          <View style={{ width: ACTION_SIZE, height: ACTION_SIZE }}>
            <ComposerIconButton label="Câmera" onPress={onCamera} size={ACTION_SIZE} fill={FIELD}>
              <CameraGlyph color={ICON} size={22} />
            </ComposerIconButton>
          </View>
        </Animated.View>
        <View style={{ width: ACTION_SIZE, height: ACTION_SIZE, marginLeft: GAP }}>
          <Animated.View
            pointerEvents={hasText ? 'none' : 'auto'}
            style={[
              { position: 'absolute', top: 0, left: 0, width: ACTION_SIZE, height: ACTION_SIZE },
              micStyle,
            ]}>
            <ComposerIconButton label="Gravar áudio" onPress={onMic} size={ACTION_SIZE} fill={COLOR_BRAND}>
              <MicGlyph color={INK} />
            </ComposerIconButton>
          </Animated.View>
          <Animated.View
            pointerEvents={hasText ? 'auto' : 'none'}
            style={[
              { position: 'absolute', top: 0, left: 0, width: ACTION_SIZE, height: ACTION_SIZE },
              sendStyle,
            ]}>
            <ComposerIconButton label="Enviar" onPress={onSend} size={ACTION_SIZE} fill={COLOR_BRAND}>
              <SendGlyph color={INK} />
            </ComposerIconButton>
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}
