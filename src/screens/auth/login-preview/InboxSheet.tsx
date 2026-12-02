import React, { ReactNode, useEffect, useState } from 'react';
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
import Svg, { Circle, Path } from 'react-native-svg';

import { CameraGlyph, ChatsGlyph, PhoneGlyph } from './glyphs';
import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { BadgeCheckIcon } from '@/svg-icons/common/BadgeCheck';
import { Icon } from '@/components-next';
import i18n from '@/i18n';
import type { AllStatusTypes, Channel, SortTypes } from '@/types';
import { SortOptions, StatusOptions } from '@/types/common/ConversationStatus';
import { getStatusTypeIcon } from '@/utils';
import {
  CHANNELS,
  ChannelMark,
  inboxViewTitle,
  InboxView,
  LABELS,
  sameInboxView,
} from './inboxCatalog';

interface SheetChannel {
  id: string;
  name: string;
  mark: ChannelMark;
  channelType?: Channel;
  medium?: string;
  officialWhatsAppApi?: boolean;
}

interface SheetLabel {
  id: string;
  name: string;
  color: string;
}

const SCRIM = 'rgba(12, 12, 12, 0.56)';
const SHEET_RADIUS = 28;
const SHEET_MS = 300;
const HIDDEN_OFFSET = 820;
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 900;
const ROW_HEIGHT = 48;
const MARK_SIZE = 28;
const LABEL_DOT = 8;
const HAIRLINE_WIDTH = 0.5;
const HEADER_BLOCK = 72;
const SHEET_SCREEN_RATIO = 0.88;

const OPEN_EASING = Easing.out(Easing.cubic);
const CLOSE_EASING = Easing.in(Easing.cubic);

interface InboxSheetProps {
  visible: boolean;
  view: InboxView;
  onClose: () => void;
  onSelect: (view: InboxView) => void;
  channels?: readonly SheetChannel[];
  labels?: readonly SheetLabel[];
  status?: string;
  sortBy?: string;
  onStatusSelect?: (status: string) => void;
  onSortSelect?: (sortBy: string) => void;
  onClearFilters?: () => void;
}

const STATUS_ORDER = Object.keys(StatusOptions) as AllStatusTypes[];
const SORT_ORDER = Object.keys(SortOptions) as SortTypes[];

const statusOptionLabel = (id: string) =>
  i18n.t(`CONVERSATION.FILTERS.STATUS.OPTIONS.${id.toUpperCase()}`);

const sortOptionLabel = (id: string) =>
  i18n.t(`CONVERSATION.FILTERS.SORT_BY.OPTIONS.${id.toUpperCase()}`);

function CheckGlyph({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12.5l4.2 4.2L19 7.5"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PeopleGlyph({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle cx="9" cy="9" r="2.4" stroke={color} strokeWidth={1.7} />
      <Circle cx="16" cy="10" r="1.8" stroke={color} strokeWidth={1.7} />
      <Path
        d="M4.6 17.2c.5-2.2 2.2-3.3 4.4-3.3s3.9 1.1 4.4 3.3"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <Path
        d="M14 14.2c.7-.4 1.5-.6 2.3-.4 1.3.3 2.2 1.4 2.6 2.9"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MailGlyph({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7.5h16v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-10z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path d="M4.5 8l7.5 5.5L19.5 8" stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
    </Svg>
  );
}

function ChannelMarkIcon({ mark, color }: { mark: ChannelMark; color: string }) {
  if (mark === 'phone') return <PhoneGlyph color={color} size={15} />;
  if (mark === 'camera') return <CameraGlyph color={color} size={15} />;
  if (mark === 'people') return <PeopleGlyph color={color} />;
  if (mark === 'mail') return <MailGlyph color={color} />;
  return <ChatsGlyph color={color} size={15} />;
}

function SheetRow({
  label,
  selected,
  last,
  onPress,
  leading,
  showOfficialApiBadge,
}: {
  label: string;
  selected: boolean;
  last: boolean;
  onPress: () => void;
  leading?: ReactNode;
  showOfficialApiBadge?: boolean;
}) {
  const palette = useChatsPalette();
  const officialApiHint = 'API oficial do WhatsApp Business';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showOfficialApiBadge ? `${label}, ${officialApiHint}` : label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: ROW_HEIGHT,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: pressed ? palette.pressed : palette.canvas,
        borderBottomWidth: last ? 0 : HAIRLINE_WIDTH,
        borderBottomColor: palette.line,
      })}>
      {leading}
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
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
        {showOfficialApiBadge ? (
          <View accessibilityLabel={officialApiHint} style={{ marginLeft: 4, flexShrink: 0 }}>
            <BadgeCheckIcon size={15} color="#2563EB" />
          </View>
        ) : null}
      </View>
      {selected ? <CheckGlyph color={palette.check} /> : null}
    </Pressable>
  );
}

function SheetGroup({ title, children }: { title: string; children: ReactNode }) {
  const palette = useChatsPalette();

  return (
    <View style={{ marginTop: 20 }}>
      <Text
        style={{
          marginLeft: 4,
          marginBottom: 8,
          color: palette.subtle,
          fontSize: 11,
          lineHeight: 14,
          letterSpacing: 0.66,
          fontFamily: 'Inter-600-20',
          textTransform: 'uppercase',
        }}>
        {title}
      </Text>
      <View
        style={{
          borderRadius: 14,
          borderWidth: 1,
          borderColor: palette.line,
          overflow: 'hidden',
          backgroundColor: palette.canvas,
        }}>
        {children}
      </View>
    </View>
  );
}

function Mark({ children }: { children: ReactNode }) {
  const palette = useChatsPalette();

  return (
    <View
      style={{
        width: MARK_SIZE,
        height: MARK_SIZE,
        borderRadius: MARK_SIZE / 2,
        backgroundColor: palette.mist,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
      }}>
      {children}
    </View>
  );
}

export function InboxSheet({
  visible,
  view,
  onClose,
  onSelect,
  channels = CHANNELS,
  labels = LABELS,
  status,
  sortBy,
  onStatusSelect,
  onSortSelect,
  onClearFilters,
}: InboxSheetProps) {
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const listMaxHeight = Math.round(height * SHEET_SCREEN_RATIO) - HEADER_BLOCK;
  const [present, setPresent] = useState(false);
  const reduceMotion = useSharedValue(false);
  const translateY = useSharedValue(HIDDEN_OFFSET);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    const apply = (enabled: boolean) => {
      reduceMotion.value = enabled;
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(apply);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', apply);
    return () => subscription.remove();
  }, [reduceMotion]);

  useEffect(() => {
    if (visible) setPresent(true);
  }, [visible]);

  useEffect(() => {
    if (!present) return;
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
      if (finished) runOnJS(setPresent)(false);
    });
  }, [backdrop, present, reduceMotion, translateY, visible]);

  const pan = Gesture.Pan()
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
    });

  const scrimStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const conversationViews: InboxView[] = [
    { kind: 'conversations', id: 'all' },
    { kind: 'conversations', id: 'unattended' },
  ];
  const showListFilters = Boolean(onStatusSelect && onSortSelect && status && sortBy);
  const canClearFilters = Boolean(onClearFilters);

  return (
    <Modal
      visible={present}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: SCRIM,
            },
            scrimStyle,
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar filtros"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1 }}
        />
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 2,
              maxHeight: Math.round(height * SHEET_SCREEN_RATIO),
              backgroundColor: palette.canvas,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              overflow: 'hidden',
            },
            sheetStyle,
          ]}>
          <GestureDetector gesture={pan}>
            <View>
              <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 6 }}>
                <View
                  style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: palette.handle }}
                />
              </View>
              <Text
                style={{
                  paddingHorizontal: 20,
                  paddingBottom: 4,
                  color: palette.ink,
                  fontSize: 20,
                  lineHeight: 26,
                  letterSpacing: -0.2,
                  fontFamily: 'Inter-600-20',
                }}>
                Filtros
              </Text>
            </View>
          </GestureDetector>
          <ScrollView
            style={{ maxHeight: listMaxHeight }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: insets.bottom + 24,
            }}
            showsVerticalScrollIndicator={false}>
            <SheetGroup title="Conversas">
              {conversationViews.map((item, index) => (
                <SheetRow
                  key={item.id}
                  label={inboxViewTitle(item)}
                  selected={sameInboxView(view, item)}
                  last={index === conversationViews.length - 1}
                  onPress={() => onSelect(item)}
                />
              ))}
            </SheetGroup>
            {showListFilters ? (
              <SheetGroup title={i18n.t('CONVERSATION.FILTERS.STATUS.TITLE')}>
                {STATUS_ORDER.map((item, index) => (
                  <SheetRow
                    key={item}
                    label={statusOptionLabel(item)}
                    selected={status === item}
                    last={index === STATUS_ORDER.length - 1}
                    onPress={() => onStatusSelect?.(item)}
                    leading={
                      <Mark>
                        <Icon icon={getStatusTypeIcon(item)} size={15} />
                      </Mark>
                    }
                  />
                ))}
              </SheetGroup>
            ) : null}
            {showListFilters ? (
              <SheetGroup title={i18n.t('CONVERSATION.FILTERS.SORT_BY.TITLE')}>
                {SORT_ORDER.map((item, index) => (
                  <SheetRow
                    key={item}
                    label={sortOptionLabel(item)}
                    selected={sortBy === item}
                    last={index === SORT_ORDER.length - 1}
                    onPress={() => onSortSelect?.(item)}
                  />
                ))}
              </SheetGroup>
            ) : null}
            {channels.length > 0 ? (
              <SheetGroup title="Canais">
                {channels.map((channel, index) => {
                  const item: InboxView = { kind: 'channel', id: channel.id };
                  return (
                    <SheetRow
                      key={channel.id}
                      label={channel.name}
                      selected={sameInboxView(view, item)}
                      last={index === channels.length - 1}
                      showOfficialApiBadge={channel.officialWhatsAppApi}
                      onPress={() => onSelect(item)}
                      leading={
                        <Mark>
                          {channel.channelType ? (
                            <FilterChannelIcon
                              channelType={channel.channelType}
                              medium={channel.medium ?? ''}
                            />
                          ) : (
                            <ChannelMarkIcon mark={channel.mark} color={palette.ink} />
                          )}
                        </Mark>
                      }
                    />
                  );
                })}
              </SheetGroup>
            ) : null}
            {labels.length > 0 ? (
              <SheetGroup title="Etiquetas">
                {labels.map((label, index) => {
                  const item: InboxView = { kind: 'label', id: label.id };
                  return (
                    <SheetRow
                      key={label.id}
                      label={label.name}
                      selected={sameInboxView(view, item)}
                      last={index === labels.length - 1}
                      onPress={() => onSelect(item)}
                      leading={
                        <View
                          style={{
                            width: LABEL_DOT,
                            height: LABEL_DOT,
                            borderRadius: LABEL_DOT / 2,
                            backgroundColor: label.color,
                            marginRight: 12,
                          }}
                        />
                      }
                    />
                  );
                })}
              </SheetGroup>
            ) : null}
            {canClearFilters ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpar filtros"
                onPress={onClearFilters}
                style={({ pressed }) => ({
                  marginTop: 28,
                  minHeight: 48,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: pressed ? palette.pressed : palette.mist,
                })}>
                <Text
                  style={{
                    color: palette.ink,
                    fontSize: 16,
                    lineHeight: 22,
                    fontFamily: 'Inter-600-20',
                  }}>
                  {i18n.t('CONVERSATION.HEADER.CLEAR_FILTER')}
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
