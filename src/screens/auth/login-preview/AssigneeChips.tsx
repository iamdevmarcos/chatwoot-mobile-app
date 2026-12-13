import React, { useCallback, useId, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useScaleAnimation } from '@/utils';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { ASSIGNEE_FILTERS, AssigneeFilter } from './inboxCatalog';

const CHIP_HEIGHT = 36;
const COUNT_HEIGHT = 18;
const FADE_WIDTH = 28;
const SCROLL_EDGE_EPSILON = 4;

interface AssigneeChipsProps {
  value: AssigneeFilter;
  counts: Record<AssigneeFilter, number>;
  onChange: (value: AssigneeFilter) => void;
  tabs?: readonly AssigneeFilter[];
  compact?: boolean;
  endPadding?: number;
}

function CountPill({ count, selected }: { count: number; selected: boolean }) {
  const palette = useChatsPalette();

  return (
    <View
      style={{
        marginLeft: 6,
        minWidth: COUNT_HEIGHT,
        height: COUNT_HEIGHT,
        paddingHorizontal: 5,
        borderRadius: COUNT_HEIGHT / 2,
        backgroundColor: selected ? palette.countSelected : palette.mist,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text
        maxFontSizeMultiplier={1.2}
        style={{
          color: selected ? palette.onChip : palette.ink,
          fontSize: 11,
          lineHeight: 14,
          fontFamily: 'Inter-500-24',
          fontVariant: ['tabular-nums'],
        }}>
        {count}
      </Text>
    </View>
  );
}

function AssigneeChip({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  const palette = useChatsPalette();
  const { handlers, animatedStyle } = useScaleAnimation({
    type: 'timing',
    value: 0.97,
    config: { duration: 120 },
  });

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${label}, ${count}`}
        onPress={onPress}
        {...handlers}
        style={{
          height: CHIP_HEIGHT,
          paddingHorizontal: 14,
          borderRadius: CHIP_HEIGHT / 2,
          borderWidth: 1,
          borderColor: selected ? palette.chip : palette.line,
          backgroundColor: selected ? palette.chip : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={{
            color: selected ? palette.onChip : palette.muted,
            fontSize: 13,
            lineHeight: 18,
            fontFamily: 'Inter-500-24',
          }}>
          {label}
        </Text>
        <CountPill count={count} selected={selected} />
      </Pressable>
    </Animated.View>
  );
}

function ScrollEdgeFade({
  side,
  visible,
  color,
  gradientId,
}: {
  side: 'left' | 'right';
  visible: boolean;
  color: string;
  gradientId: string;
}) {
  if (!visible) {
    return null;
  }

  const x1 = side === 'right' ? '0%' : '100%';
  const x2 = side === 'right' ? '100%' : '0%';

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: FADE_WIDTH,
        [side]: 0,
        zIndex: 1,
      }}>
      <Svg width={FADE_WIDTH} height={CHIP_HEIGHT}>
        <Defs>
          <LinearGradient id={gradientId} x1={x1} y1="0%" x2={x2} y2="0%">
            <Stop offset="0%" stopColor={color} stopOpacity={0} />
            <Stop offset="100%" stopColor={color} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={FADE_WIDTH} height={CHIP_HEIGHT} fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

export function AssigneeChips({
  value,
  counts,
  onChange,
  tabs,
  compact = false,
  endPadding = 16,
}: AssigneeChipsProps) {
  const visibleTabs = tabs ?? ASSIGNEE_FILTERS.map(filter => filter.id);
  const palette = useChatsPalette();
  const gradientBaseId = useId().replace(/:/g, '');
  const [layoutWidth, setLayoutWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);

  const hasOverflow = contentWidth > layoutWidth + 1;
  const maxScrollX = Math.max(0, contentWidth - layoutWidth);
  const showRightFade = hasOverflow && scrollX < maxScrollX - SCROLL_EDGE_EPSILON;
  const showLeftFade = hasOverflow && scrollX > SCROLL_EDGE_EPSILON;

  const onScroll = useCallback((x: number) => {
    setScrollX(x);
  }, []);

  return (
    <View
      style={{
        marginTop: compact ? 0 : 14,
        marginBottom: compact ? 0 : 4,
        alignSelf: 'stretch',
      }}
      onLayout={event => setLayoutWidth(event.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        nestedScrollEnabled
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={event => onScroll(event.nativeEvent.contentOffset.x)}
        onContentSizeChange={width => setContentWidth(width)}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{
          paddingLeft: 16,
          paddingRight: hasOverflow ? endPadding + 4 : endPadding,
          gap: 8,
          alignItems: 'center',
        }}>
        {ASSIGNEE_FILTERS.filter(filter => visibleTabs.includes(filter.id)).map(filter => (
          <AssigneeChip
            key={filter.id}
            label={filter.label}
            count={counts[filter.id]}
            selected={value === filter.id}
            onPress={() => onChange(filter.id)}
          />
        ))}
      </ScrollView>
      <ScrollEdgeFade
        side="right"
        visible={showRightFade}
        color={palette.canvas}
        gradientId={`${gradientBaseId}-right`}
      />
      <ScrollEdgeFade
        side="left"
        visible={showLeftFade}
        color={palette.canvas}
        gradientId={`${gradientBaseId}-left`}
      />
    </View>
  );
}
