import React, { type ReactElement, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components-next/common';
import i18n from '@/i18n';
import { ScalePressable } from '@/screens/crm/components/crmUi';
import {
  AttachFileIcon,
  CameraIcon,
  MacrosIcon,
  PhotosIcon,
  WhatsAppMonochromeIcon,
} from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';

import { COMPOSER_TIMING } from './composerMotion';

const COLUMNS = 4;
const ROW_HEIGHT = 92;
const PANEL_PADDING = 20;
const ICON_SIZE = 28;
const KEYBOARD_RISE_MS = 300;

export type AttachmentKey = 'photos' | 'camera' | 'attach_file' | 'macros' | 'whatsapp_templates';

type AttachmentOption = {
  key: AttachmentKey;
  titleKey: string;
  color: string;
  icon: (color: string) => ReactElement;
};

const OPTIONS: AttachmentOption[] = [
  {
    key: 'photos',
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.PHOTOS',
    color: 'text-blue-800',
    icon: color => <PhotosIcon stroke={color} strokeOpacity={1} />,
  },
  {
    key: 'camera',
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.CAMERA',
    color: 'text-gray-950',
    icon: color => <CameraIcon stroke={color} strokeOpacity={1} />,
  },
  {
    key: 'attach_file',
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.ATTACH_FILE',
    color: 'text-blue-800',
    icon: color => <AttachFileIcon stroke={color} strokeOpacity={1} />,
  },
  {
    key: 'macros',
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.MACROS',
    color: 'text-amber-800',
    icon: color => <MacrosIcon stroke={color} strokeOpacity={1} />,
  },
  {
    key: 'whatsapp_templates',
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.WHATSAPP_TEMPLATES',
    color: 'text-green-800',
    icon: color => <WhatsAppMonochromeIcon stroke={color} />,
  },
];

type AttachmentPanelProps = {
  open: boolean;
  showTemplates: boolean;
  keyboardOpening: boolean;
  onSelect: (key: AttachmentKey) => void;
};

export const AttachmentPanel = ({
  open,
  showTemplates,
  keyboardOpening,
  onSelect,
}: AttachmentPanelProps) => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const { height: keyboardHeight, progress: keyboardProgress } = useReanimatedKeyboardAnimation();
  const progress = useSharedValue(open ? 1 : 0);
  const options = OPTIONS.filter(option => showTemplates || option.key !== 'whatsapp_templates');
  const contentHeight = Math.ceil(options.length / COLUMNS) * ROW_HEIGHT + PANEL_PADDING;
  const panelHeight = contentHeight + bottom;

  useEffect(() => {
    const delay = !open && keyboardOpening ? KEYBOARD_RISE_MS : 0;
    progress.value = withDelay(delay, withTiming(open ? 1 : 0, COMPOSER_TIMING));
  }, [open, keyboardOpening, progress]);

  const panelStyle = useAnimatedStyle(
    () => ({
      height: Math.max(0, progress.value * panelHeight - Math.abs(keyboardHeight.value)),
      marginBottom: progress.value * -bottom * (1 - keyboardProgress.value),
      opacity: progress.value,
    }),
    [panelHeight, bottom],
  );

  return (
    <Animated.View
      testID="attachment-panel"
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[tailwind.style('bg-white'), styles.panel, panelStyle]}>
      <View style={styles.grid}>
        {options.map(option => (
          <ScalePressable
            key={option.key}
            testID={`attachment-${option.key}`}
            accessibilityRole="button"
            disabled={!open}
            onPress={() => onSelect(option.key)}
            style={styles.option}>
            <View style={[tailwind.style('bg-gray-100'), styles.tile]}>
              <Icon icon={option.icon(tailwind.color(option.color) ?? '')} size={ICON_SIZE} />
            </View>
            <Text
              numberOfLines={1}
              style={tailwind.style('text-sm font-inter-normal-20 text-gray-950')}>
              {i18n.t(option.titleKey)}
            </Text>
          </ScalePressable>
        ))}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  panel: { overflow: 'hidden', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: PANEL_PADDING, paddingHorizontal: 8 },
  option: { width: `${100 / COLUMNS}%`, height: ROW_HEIGHT, alignItems: 'center', gap: 8 },
  tile: {
    width: 68,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
