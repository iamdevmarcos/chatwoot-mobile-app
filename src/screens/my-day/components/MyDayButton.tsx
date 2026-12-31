import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTourTarget } from '@/screens/guided-tour/GuidedTourContext';
import { AlertIcon, CheckIcon } from '@/screens/crm/components/crmIcons';
import { CRM_TONES } from '@/screens/crm/components/crmUi';

import { MyDayGlass } from './MyDayGlass';

const BUTTON_HEIGHT = 48;
const COUNT_SIZE = 28;
const EDGE = 16;
const BOTTOM_GAP = 12;
const COUNT_LIMIT = 99;
const STATE_ICON_SIZE = 16;
const INSET = (BUTTON_HEIGHT - COUNT_SIZE) / 2;
const LABEL_START = 8;
const LABEL_GAP = 10;
const LABEL_MAX_WIDTH = 240;
const LABEL_FADE_START = 0.75;
const RESIZE_MS = 250;

export const MY_DAY_LIST_INSET = BUTTON_HEIGHT + 2 * BOTTOM_GAP;

export const MyDayButton = ({
  count,
  failed,
  compact,
  onPress,
}: {
  count: number;
  failed: boolean;
  compact: boolean;
  onPress: () => void;
}) => {
  const palette = useChatsPalette();
  const tourTarget = useTourTarget('chats-my-day');
  const StateIcon = failed ? AlertIcon : CheckIcon;
  const emptyLabel = i18n.t(failed ? 'MY_DAY.OPEN_FAILED' : 'MY_DAY.OPEN_EMPTY');
  const [labelWidth, setLabelWidth] = useState(0);
  const expanded = useSharedValue(compact ? 0 : 1);

  useEffect(() => {
    expanded.value = withTiming(compact ? 0 : 1, {
      duration: RESIZE_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [compact, expanded]);

  const labelStyle = useAnimatedStyle(() => ({
    width: interpolate(
      expanded.value,
      [0, 1],
      [0, labelWidth > 0 ? LABEL_START + labelWidth + LABEL_GAP : 0],
      'clamp',
    ),
    opacity: interpolate(expanded.value, [LABEL_FADE_START, 1], [0, 1], 'clamp'),
  }));

  return (
    <Pressable
      {...tourTarget}
      testID="my-day-button"
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? i18n.t('MY_DAY.OPEN', { count }) : emptyLabel}
      onPress={onPress}
      style={{
        position: 'absolute',
        right: EDGE,
        bottom: BOTTOM_GAP,
      }}>
      <MyDayGlass radius={BUTTON_HEIGHT / 2}>
        <View
          style={{
            height: BUTTON_HEIGHT,
            minWidth: BUTTON_HEIGHT,
            paddingHorizontal: INSET,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Animated.View
            testID="my-day-label"
            style={[{ height: BUTTON_HEIGHT, overflow: 'hidden' }, labelStyle]}>
            <View
              style={{
                position: 'absolute',
                right: LABEL_GAP,
                width: LABEL_MAX_WIDTH,
                height: BUTTON_HEIGHT,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-end',
              }}>
              <Text
                numberOfLines={1}
                onLayout={event => setLabelWidth(event.nativeEvent.layout.width)}
                style={{ color: palette.ink, fontSize: 15, fontFamily: 'Inter-600-20' }}>
                {i18n.t('MY_DAY.TITLE')}
              </Text>
            </View>
          </Animated.View>
          <View
            style={{
              minWidth: COUNT_SIZE,
              height: COUNT_SIZE,
              paddingHorizontal: 6,
              borderRadius: COUNT_SIZE / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: CRM_TONES.neon,
            }}>
            {count > 0 ? (
              <Text style={{ color: CRM_TONES.neonInk, fontSize: 14, fontFamily: 'Inter-600-20' }}>
                {count > COUNT_LIMIT ? `${COUNT_LIMIT}+` : count}
              </Text>
            ) : (
              <StateIcon color={CRM_TONES.neonInk} size={STATE_ICON_SIZE} />
            )}
          </View>
        </View>
      </MyDayGlass>
    </Pressable>
  );
};
