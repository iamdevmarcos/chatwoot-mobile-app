import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useScaleAnimation } from '@/utils';

import { ASSIGNEE_FILTERS, AssigneeFilter } from './inboxCatalog';

const INK = '#0C0C0C';
const INK_MUTED = '#5C5C5C';
const NEON = '#70F250';
const HAIRLINE = '#E4E4E4';
const MIST = '#EEEEEE';
const CHIP_HEIGHT = 36;
const COUNT_HEIGHT = 18;

interface AssigneeChipsProps {
  value: AssigneeFilter;
  counts: Record<AssigneeFilter, number>;
  onChange: (value: AssigneeFilter) => void;
}

function CountPill({ count, selected }: { count: number; selected: boolean }) {
  return (
    <View
      style={{
        marginLeft: 6,
        minWidth: COUNT_HEIGHT,
        height: COUNT_HEIGHT,
        paddingHorizontal: 5,
        borderRadius: COUNT_HEIGHT / 2,
        backgroundColor: selected ? 'rgba(12, 12, 12, 0.12)' : MIST,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text
        maxFontSizeMultiplier={1.2}
        style={{
          color: INK,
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
          borderColor: selected ? NEON : HAIRLINE,
          backgroundColor: selected ? NEON : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={{
            color: selected ? INK : INK_MUTED,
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

export function AssigneeChips({ value, counts, onChange }: AssigneeChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginTop: 10, marginBottom: 8, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      {ASSIGNEE_FILTERS.map(filter => (
        <AssigneeChip
          key={filter.id}
          label={filter.label}
          count={counts[filter.id]}
          selected={value === filter.id}
          onPress={() => onChange(filter.id)}
        />
      ))}
    </ScrollView>
  );
}
