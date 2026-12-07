import React, { useEffect } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { SuperellipseView } from '@/components-next/superellipse/SuperellipseView';
import { tailwind } from '@/theme';
import { useHaptic } from '@/utils';

import { ChatsGlyph, CommunitiesGlyph, PhoneGlyph, UpdatesGlyph } from './glyphs';

const EXPANDED_HEIGHT = 58;
const BAR_MARGIN = 12;
const ROW_PAD_H = 4;
const LABEL_HEIGHT = 13;
const ICON_SIZE = 21;
const ITEM_GAP = 2;
const ITEM_PAD_V = 7;
const HIGHLIGHT_HEIGHT = ICON_SIZE + LABEL_HEIGHT + ITEM_GAP + ITEM_PAD_V * 2;
const SLIDE_SPRING = { duration: 420, dampingRatio: 0.82 };

const ACTIVE = '#0C0C0C';
const INACTIVE = '#8E8E93';
const HIGHLIGHT = 'rgba(120, 120, 128, 0.16)';
const SOLID = 'rgba(247, 247, 247, 0.96)';
import { COLOR_SIDEBAR, COLOR_SIDEBAR_ACCENT } from '@/theme/brandColors';

export type HomeTab = 'updates' | 'calls' | 'communities' | 'chats' | 'you';

interface ChatsTabBarProps {
  activeTab: HomeTab;
  onChange: (tab: HomeTab) => void;
  bottomInset: number;
}

const TABS: { id: HomeTab; label: string; badge?: number }[] = [
  { id: 'updates', label: 'Atualizações' },
  { id: 'calls', label: 'Chamadas', badge: 2 },
  { id: 'communities', label: 'Comunidades' },
  { id: 'chats', label: 'Conversas', badge: 4 },
  { id: 'you', label: 'Você' },
];

function TabIcon({ id, color }: { id: HomeTab; color: string }) {
  if (id === 'updates') return <UpdatesGlyph color={color} size={ICON_SIZE} />;
  if (id === 'calls') return <PhoneGlyph color={color} size={ICON_SIZE} />;
  if (id === 'communities') return <CommunitiesGlyph color={color} size={ICON_SIZE} />;
  if (id === 'chats') return <ChatsGlyph color={color} size={ICON_SIZE} />;
  return (
    <View
      style={{
        width: ICON_SIZE,
        height: ICON_SIZE,
        borderRadius: ICON_SIZE / 2,
        backgroundColor: COLOR_SIDEBAR,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={tailwind.style('text-[9px] font-inter-semibold-20 text-white')}>eu</Text>
    </View>
  );
}

export function ChatsTabBar({ activeTab, onChange, bottomInset }: ChatsTabBarProps) {
  const { width } = useWindowDimensions();
  const tick = useHaptic('selection');
  const activeIndex = Math.max(
    TABS.findIndex(tab => tab.id === activeTab),
    0,
  );
  const slideIndex = useSharedValue(activeIndex);
  const barWidth = width - BAR_MARGIN * 2;
  const itemWidth = (barWidth - ROW_PAD_H * 2) / TABS.length;

  useEffect(() => {
    slideIndex.value = withSpring(activeIndex, SLIDE_SPRING);
  }, [activeIndex, slideIndex]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: ROW_PAD_H + itemWidth * slideIndex.value }],
  }));

  return (
    <View
      style={{
        position: 'absolute',
        left: BAR_MARGIN,
        right: BAR_MARGIN,
        bottom: Math.max(bottomInset - 16, 12),
        height: EXPANDED_HEIGHT,
      }}>
      <SuperellipseView
        color={SOLID}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: (EXPANDED_HEIGHT - HIGHLIGHT_HEIGHT) / 2,
            width: itemWidth,
            height: HIGHLIGHT_HEIGHT,
          },
          highlightStyle,
        ]}>
        <SuperellipseView color={HIGHLIGHT} style={{ flex: 1 }} />
      </Animated.View>
      <View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: ROW_PAD_H }}>
        {TABS.map((tab, index) => {
          const isActive = tab.id === activeTab;
          const color = isActive ? ACTIVE : INACTIVE;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => {
                slideIndex.value = withSpring(index, SLIDE_SPRING);
                onChange(tab.id);
                tick();
              }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ alignItems: 'center' }}>
                <View>
                  <TabIcon id={tab.id} color={color} />
                  {tab.badge ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: -5,
                        right: -9,
                        minWidth: 16,
                        height: 16,
                        paddingHorizontal: 4,
                        borderRadius: 8,
                        backgroundColor: COLOR_SIDEBAR_ACCENT,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Text
                        style={tailwind.style('text-[10px] font-inter-semibold-20 text-[#0C0C0C]')}>
                        {tab.badge}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    tailwind.style('font-inter-semibold-20'),
                    { fontSize: 9.5, marginTop: ITEM_GAP, color },
                  ]}>
                  {tab.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const CHATS_TAB_BAR_HEIGHT = EXPANDED_HEIGHT;
