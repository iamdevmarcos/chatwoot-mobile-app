import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import type { InboxView } from '@/screens/auth/login-preview/inboxCatalog';
import { DEFAULT_INBOX_VIEW, sameInboxView } from '@/screens/auth/login-preview/inboxCatalog';
import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { BadgeCheckIcon } from '@/svg-icons/common/BadgeCheck';
import { defaultFilterState } from '@/store/conversation/conversationFilterSlice';
import {
  sortApiFromSelection,
  sortSelectionFromApi,
  type SortDirection,
  type SortField,
} from '@/store/conversation/conversationSort';

import {
  channelSummary,
  FILTER_SORT_FIELDS,
  FILTER_STATUS_OPTIONS,
  refineSummary,
} from './conversationFilterModel';
import type { FilterChannel, FilterLabel } from './conversationListFilters';

const SHEET_RADIUS = 28;
const APPLY_INK = '#0C0C0C';
const HIDDEN_OFFSET = 900;
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 900;
const SHEET_MS = 280;
const OPEN_EASING = Easing.out(Easing.cubic);
const CLOSE_EASING = Easing.in(Easing.cubic);

export type ListFilterDraft = {
  status: string;
  sortBy: string;
  view: InboxView;
};

type SheetPage = 'main' | 'channels' | 'labels';

function CheckGlyph({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12.5l4.2 4.2L19 7.5"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Chevron({ color, direction = 'right' }: { color: string; direction?: 'right' | 'left' }) {
  const d = direction === 'left' ? 'M14.5 6.5L9 12l5.5 5.5' : 'M9.5 6.5L15 12l-5.5 5.5';
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d={d} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function SectionLabel({ title }: { title: string }) {
  const palette = useChatsPalette();
  return (
    <Text
      style={{
        marginTop: 22,
        marginBottom: 10,
        color: palette.subtle,
        fontSize: 11,
        lineHeight: 14,
        letterSpacing: 0.8,
        fontFamily: 'Inter-600-20',
      }}>
      {title}
    </Text>
  );
}

function ChoicePill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const palette = useChatsPalette();
  const selectedBg = palette.isDark ? 'rgba(112, 242, 80, 0.16)' : 'rgba(8, 63, 58, 0.08)';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 40,
        paddingHorizontal: 14,
        marginRight: 8,
        marginBottom: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: selected ? palette.check : palette.line,
        backgroundColor: selected ? selectedBg : palette.canvas,
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      {selected ? (
        <View style={{ marginRight: 6 }}>
          <CheckGlyph color={palette.check} />
        </View>
      ) : null}
      <Text
        style={{
          color: selected ? palette.check : palette.ink,
          fontSize: 15,
          lineHeight: 20,
          fontFamily: selected ? 'Inter-600-20' : 'Inter-500-24',
        }}>
        {label}
      </Text>
    </Pressable>
  );
}

function FilterOptionRow({
  label,
  selected,
  last,
  onPress,
  leading,
  official,
}: {
  label: string;
  selected: boolean;
  last?: boolean;
  onPress: () => void;
  leading?: React.ReactNode;
  official?: boolean;
}) {
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: pressed ? palette.pressed : palette.canvas,
        borderBottomWidth: last ? 0 : 0.5,
        borderBottomColor: palette.line,
      })}>
      {leading ? <View style={{ marginRight: 12 }}>{leading}</View> : null}
      <Text
        numberOfLines={1}
        style={{
          flexShrink: 1,
          color: palette.ink,
          fontSize: 16,
          lineHeight: 22,
          fontFamily: selected ? 'Inter-600-20' : 'Inter-400-20',
        }}>
        {label}
      </Text>
      {official ? (
        <View style={{ marginLeft: 4 }}>
          <BadgeCheckIcon size={15} color="#2563EB" />
        </View>
      ) : null}
      <View style={{ flex: 1 }} />
      {selected ? <CheckGlyph color={palette.check} /> : null}
    </Pressable>
  );
}

function RefineRow({
  title,
  value,
  onPress,
}: {
  title: string;
  value: string;
  onPress: () => void;
}) {
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        minHeight: 52,
        marginBottom: 10,
        paddingHorizontal: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: palette.line,
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      <Text style={{ flex: 1, color: palette.ink, fontSize: 16, fontFamily: 'Inter-500-24' }}>
        {title}
      </Text>
      <Text
        numberOfLines={1}
        style={{ maxWidth: 160, color: palette.muted, fontSize: 15, fontFamily: 'Inter-400-20' }}>
        {value}
      </Text>
      <View style={{ marginLeft: 4 }}>
        <Chevron color={palette.subtle} />
      </View>
    </Pressable>
  );
}

export function ConversationFiltersSheet({
  visible,
  draft,
  channels,
  labels,
  onClose,
  onApply,
  onClear,
}: {
  visible: boolean;
  draft: ListFilterDraft;
  channels: readonly FilterChannel[];
  labels: readonly FilterLabel[];
  onClose: () => void;
  onApply: (next: ListFilterDraft) => void;
  onClear: () => void;
}) {
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [page, setPage] = useState<SheetPage>('main');
  const [local, setLocal] = useState(draft);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    if (!visible) {
      return;
    }
    setLocal(draftRef.current);
    setPage('main');
  }, [visible]);

  const selection = sortSelectionFromApi(local.sortBy);
  const setField = (field: SortField) => {
    setLocal(current => ({
      ...current,
      sortBy: sortApiFromSelection(field, sortSelectionFromApi(current.sortBy).direction),
    }));
  };
  const setDirection = (direction: SortDirection) => {
    setLocal(current => ({
      ...current,
      sortBy: sortApiFromSelection(sortSelectionFromApi(current.sortBy).field, direction),
    }));
  };

  const clearDraft = () => {
    setLocal({
      status: defaultFilterState.status,
      sortBy: defaultFilterState.sort_by,
      view: DEFAULT_INBOX_VIEW,
    });
    setPage('main');
    onClear();
  };

  const [present, setPresent] = useState(false);
  const reduceMotion = useSharedValue(false);
  const translateY = useSharedValue(HIDDEN_OFFSET);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setPresent(true);
    }
  }, [visible]);

  useEffect(() => {
    const apply = (enabled: boolean) => {
      reduceMotion.value = enabled;
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(apply);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', apply);
    return () => subscription.remove();
  }, [reduceMotion]);

  useEffect(() => {
    if (!present) {
      return;
    }
    const duration = reduceMotion.value ? 0 : SHEET_MS;
    if (visible) {
      translateY.value = HIDDEN_OFFSET;
      backdrop.value = 0;
      translateY.value = withTiming(0, { duration, easing: OPEN_EASING });
      backdrop.value = withTiming(1, { duration, easing: OPEN_EASING });
      return;
    }
    backdrop.value = withTiming(0, { duration, easing: CLOSE_EASING });
    translateY.value = withTiming(HIDDEN_OFFSET, { duration, easing: CLOSE_EASING }, finished => {
      if (finished) {
        runOnJS(setPresent)(false);
      }
    });
  }, [backdrop, present, reduceMotion, translateY, visible]);

  const pan = Gesture.Simultaneous(
    Gesture.Pan()
      .activeOffsetY(8)
      .onUpdate(event => {
        translateY.value = Math.max(0, event.translationY);
      })
      .onEnd(event => {
        if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
          runOnJS(onClose)();
          return;
        }
        translateY.value = withTiming(0, {
          duration: reduceMotion.value ? 0 : 200,
          easing: OPEN_EASING,
        });
      }),
    Gesture.Native(),
  );

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value * (1 - Math.min(translateY.value / 480, 0.85)),
  }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal
      visible={present}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: 'rgba(12, 12, 12, 0.56)',
            },
            scrimStyle,
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar filtros"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <Animated.View
          style={[
            {
              maxHeight: Math.round(height * 0.92),
              backgroundColor: palette.canvas,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              overflow: 'hidden',
              paddingBottom: insets.bottom + 12,
            },
            sheetStyle,
          ]}>
          <GestureDetector gesture={pan}>
            <View>
              <View style={{ alignItems: 'center', paddingTop: 10 }}>
                <View
                  style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: palette.handle }}
                />
              </View>
              <View
                style={{
                  minHeight: 48,
                  paddingLeft: 20,
                  paddingRight: 88,
                  justifyContent: 'center',
                }}>
                {page === 'main' ? (
                  <Text
                    style={{
                      color: palette.ink,
                      fontSize: 22,
                      lineHeight: 28,
                      fontFamily: 'Inter-600-20',
                    }}>
                    Filtros
                  </Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Voltar"
                    onPress={() => setPage('main')}
                    style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }}>
                    <Chevron color={palette.ink} direction="left" />
                    <Text
                      style={{
                        marginLeft: 6,
                        color: palette.ink,
                        fontSize: 22,
                        lineHeight: 28,
                        fontFamily: 'Inter-600-20',
                      }}>
                      {page === 'channels' ? 'Canais' : 'Etiquetas'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </GestureDetector>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpar filtros"
            onPress={clearDraft}
            hitSlop={8}
            style={{
              position: 'absolute',
              top: 14,
              right: 20,
              height: 48,
              justifyContent: 'center',
            }}>
            <Text style={{ color: palette.check, fontSize: 16, fontFamily: 'Inter-600-20' }}>
              Limpar
            </Text>
          </Pressable>

          <ScrollView
            nestedScrollEnabled
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }}
            showsVerticalScrollIndicator={false}>
            {page === 'main' ? (
              <>
                <SectionLabel title="STATUS" />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {FILTER_STATUS_OPTIONS.map(option => (
                    <ChoicePill
                      key={option.id}
                      label={option.label}
                      selected={local.status === option.id}
                      onPress={() => setLocal(current => ({ ...current, status: option.id }))}
                    />
                  ))}
                </View>
                <SectionLabel title="ORDENAR POR" />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {FILTER_SORT_FIELDS.map(option => (
                    <ChoicePill
                      key={option.id}
                      label={option.label}
                      selected={selection.field === option.id}
                      onPress={() => setField(option.id)}
                    />
                  ))}
                </View>
                <View
                  style={{
                    alignSelf: 'flex-start',
                    marginTop: 4,
                    padding: 3,
                    borderRadius: 12,
                    backgroundColor: palette.field,
                    flexDirection: 'row',
                  }}>
                  {(
                    [
                      { id: 'desc', label: 'Recentes primeiro' },
                      { id: 'asc', label: 'Antigas primeiro' },
                    ] as const
                  ).map(option => {
                    const selected = selection.direction === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setDirection(option.id)}
                        style={{
                          minHeight: 36,
                          paddingHorizontal: 12,
                          borderRadius: 10,
                          backgroundColor: selected ? palette.canvas : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <Text
                          style={{
                            color: selected ? palette.ink : palette.muted,
                            fontSize: 14,
                            fontFamily: selected ? 'Inter-600-20' : 'Inter-500-24',
                          }}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <SectionLabel title="REFINAR" />
                <RefineRow
                  title="Canais"
                  value={channelSummary(local.view, channels)}
                  onPress={() => setPage('channels')}
                />
                <RefineRow
                  title="Mais filtros"
                  value={refineSummary(local.view, labels)}
                  onPress={() => setPage('labels')}
                />
              </>
            ) : null}

            {page === 'channels' ? (
              <View
                style={{
                  marginTop: 12,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: palette.line,
                  overflow: 'hidden',
                }}>
                <FilterOptionRow
                  label="Todos"
                  selected={local.view.kind !== 'channel'}
                  last={channels.length === 0}
                  onPress={() =>
                    setLocal(current => ({
                      ...current,
                      view:
                        current.view.kind === 'label' || current.view.id === 'unattended'
                          ? current.view
                          : DEFAULT_INBOX_VIEW,
                    }))
                  }
                />
                {channels.map((channel, index) => {
                  const item: InboxView = { kind: 'channel', id: channel.id };
                  return (
                    <FilterOptionRow
                      key={channel.id}
                      label={channel.name}
                      selected={sameInboxView(local.view, item)}
                      last={index === channels.length - 1}
                      official={channel.officialWhatsAppApi}
                      onPress={() => setLocal(current => ({ ...current, view: item }))}
                      leading={
                        <FilterChannelIcon
                          channelType={channel.channelType}
                          medium={channel.medium}
                        />
                      }
                    />
                  );
                })}
              </View>
            ) : null}

            {page === 'labels' ? (
              <View
                style={{
                  marginTop: 12,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: palette.line,
                  overflow: 'hidden',
                }}>
                <FilterOptionRow
                  label="Não atendidas"
                  selected={local.view.kind === 'conversations' && local.view.id === 'unattended'}
                  onPress={() =>
                    setLocal(current => ({
                      ...current,
                      view: { kind: 'conversations', id: 'unattended' },
                    }))
                  }
                />
                <FilterOptionRow
                  label="Todas as etiquetas"
                  selected={
                    local.view.kind !== 'label' &&
                    !(local.view.kind === 'conversations' && local.view.id === 'unattended')
                  }
                  last={labels.length === 0}
                  onPress={() =>
                    setLocal(current => ({
                      ...current,
                      view: current.view.kind === 'channel' ? current.view : DEFAULT_INBOX_VIEW,
                    }))
                  }
                />
                {labels.map((label, index) => {
                  const item: InboxView = { kind: 'label', id: label.id };
                  return (
                    <FilterOptionRow
                      key={label.id}
                      label={label.name}
                      selected={sameInboxView(local.view, item)}
                      last={index === labels.length - 1}
                      onPress={() => setLocal(current => ({ ...current, view: item }))}
                      leading={
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: label.color,
                          }}
                        />
                      }
                    />
                  );
                })}
              </View>
            ) : null}
          </ScrollView>

          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Aplicar filtros"
              onPress={() => onApply(local)}
              style={{
                minHeight: 52,
                borderRadius: 16,
                backgroundColor: palette.check,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text
                style={{
                  color: palette.isDark ? APPLY_INK : '#FFFFFF',
                  fontSize: 16,
                  fontFamily: 'Inter-600-20',
                }}>
                Aplicar filtros
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
