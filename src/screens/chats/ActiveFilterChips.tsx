import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import type { ActiveFilterChip } from './conversationFilterModel';

const CHIP_HEIGHT = 32;

function CloseGlyph({ color }: { color: string }) {
  return (
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
      <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

function DirectionGlyph({ color, direction }: { color: string; direction: 'asc' | 'desc' }) {
  const down = direction === 'desc';
  return (
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
      <Path
        d={down ? 'M12 5v14M7 14l5 5 5-5' : 'M12 19V5M7 10l5-5 5 5'}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ActiveFilterChips({
  chips,
  onRemove,
  onToggleSort,
  onClear,
}: {
  chips: ActiveFilterChip[];
  onRemove: (id: ActiveFilterChip['id']) => void;
  onToggleSort: () => void;
  onClear: () => void;
}) {
  const palette = useChatsPalette();
  if (chips.length === 0) {
    return null;
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 4 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: 16, paddingRight: 8, alignItems: 'center' }}>
        {chips.map(chip => {
          const isSort = chip.id === 'sort';
          return (
            <Pressable
              key={chip.id}
              accessibilityRole="button"
              accessibilityLabel={
                isSort ? `${chip.label}, inverter ordem` : `Remover filtro ${chip.label}`
              }
              onPress={() => (isSort ? onToggleSort() : onRemove(chip.id))}
              style={{
                height: CHIP_HEIGHT,
                paddingHorizontal: 12,
                marginRight: 8,
                borderRadius: CHIP_HEIGHT / 2,
                borderWidth: 1,
                borderColor: palette.line,
                backgroundColor: palette.canvas,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              {chip.dot ? (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: chip.dot,
                    marginRight: 6,
                  }}
                />
              ) : null}
              {chip.channelType ? (
                <View style={{ marginRight: 6 }}>
                  <FilterChannelIcon channelType={chip.channelType} medium={chip.medium ?? ''} />
                </View>
              ) : null}
              <Text
                style={{
                  color: palette.ink,
                  fontSize: 13,
                  lineHeight: 18,
                  fontFamily: 'Inter-500-24',
                }}>
                {chip.label}
              </Text>
              <View style={{ marginLeft: 6 }}>
                {isSort && chip.direction ? (
                  <DirectionGlyph color={palette.muted} direction={chip.direction} />
                ) : (
                  <CloseGlyph color={palette.muted} />
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Limpar filtros"
        onPress={onClear}
        hitSlop={8}
        style={{ paddingRight: 16, paddingLeft: 4 }}>
        <Text
          style={{
            color: palette.check,
            fontSize: 14,
            lineHeight: 18,
            fontFamily: 'Inter-600-20',
          }}>
          Limpar
        </Text>
      </Pressable>
    </View>
  );
}
