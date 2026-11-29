import React, { ReactNode, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tailwind } from '@/theme';
import { useHaptic } from '@/utils';

import { AssigneeChips } from './login-preview/AssigneeChips';
import { ChatsTabBar, CHATS_TAB_BAR_HEIGHT, HomeTab } from './login-preview/ChatsTabBar';
import { ConversationRow } from './login-preview/ConversationRow';
import { CameraGlyph, MenuDotsGlyph, PlusGlyph, SearchGlyph } from './login-preview/glyphs';
import {
  AssigneeFilter,
  conversationMatchesInbox,
  DEFAULT_INBOX_VIEW,
  InboxView,
  inboxViewDot,
  inboxViewTitle,
} from './login-preview/inboxCatalog';
import { InboxSheet } from './login-preview/InboxSheet';
import { LiquidGlass, liquidGlassEnabled } from './login-preview/LiquidGlass';
import { EmptyConversations } from './login-preview/EmptyConversations';
import { MOCK_CONVERSATIONS, MockConversation } from './login-preview/mockConversations';
import { mockToChatsRow } from './login-preview/mockToChatsRow';
import type { ChatsListRowData } from '@/screens/chats/chatsRowTypes';

const CANVAS = '#FFFFFF';
const INK = '#0C0C0C';
const INK_MUTED = '#5C5C5C';
const FOREST = '#083F3A';
const NEON = '#70F250';
const FIELD = '#F2F2F7';
const ICON_MUTED = '#8E8E93';
const CIRCLE_BORDER = '#E4E4E4';
const ACTION_SIZE = 36;
const FILTER_DOT = 8;

const TITLES: Record<HomeTab, string> = {
  updates: 'Atualizações',
  calls: 'Chamadas',
  communities: 'Comunidades',
  chats: 'Conversas',
  you: 'Você',
};

function renderConversation({ item }: { item: ChatsListRowData }) {
  return <ConversationRow conversation={item} />;
}

function isDefaultView(view: InboxView) {
  return view.kind === 'conversations' && view.id === 'all';
}

function CircleAction({
  label,
  filled,
  onPress,
  children,
}: {
  label: string;
  filled?: boolean;
  onPress?: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: ACTION_SIZE,
        height: ACTION_SIZE,
        borderRadius: ACTION_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: liquidGlassEnabled ? 'transparent' : filled ? NEON : CANVAS,
        borderWidth: liquidGlassEnabled || filled ? 0 : 1,
        borderColor: CIRCLE_BORDER,
      }}>
      <LiquidGlass radius={ACTION_SIZE / 2} tintColor={filled ? NEON : undefined} />
      {children}
    </Pressable>
  );
}

function ChatsListHeader({
  caption,
  captionDot,
  assignee,
  counts,
  onAssignee,
}: {
  caption: string | null;
  captionDot: string | null;
  assignee: AssigneeFilter;
  counts: Record<AssigneeFilter, number>;
  onAssignee: (value: AssigneeFilter) => void;
}) {
  return (
    <View>
      <Text
        style={[
          tailwind.style('font-inter-semibold-20 px-4'),
          { color: INK, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
        ]}>
        {TITLES.chats}
      </Text>
      {caption ? (
        <View style={tailwind.style('flex-row items-center px-4 mt-0.5')}>
          {captionDot ? (
            <View
              style={{
                width: FILTER_DOT,
                height: FILTER_DOT,
                borderRadius: FILTER_DOT / 2,
                backgroundColor: captionDot,
                marginRight: 6,
              }}
            />
          ) : null}
          <Text
            numberOfLines={1}
            style={{ color: INK_MUTED, fontSize: 13, lineHeight: 18, fontFamily: 'Inter-500-24' }}>
            {caption}
          </Text>
        </View>
      ) : null}
      <View
        style={{
          marginHorizontal: 16,
          marginTop: 10,
          marginBottom: 2,
          height: 36,
          borderRadius: 10,
          backgroundColor: liquidGlassEnabled ? 'transparent' : FIELD,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 10,
        }}>
        <LiquidGlass radius={10} />
        <SearchGlyph color={ICON_MUTED} />
        <Text
          style={[
            tailwind.style('flex-1 ml-2 text-[16px] font-inter-normal-20'),
            { color: ICON_MUTED },
          ]}>
          Pergunte ao cria.chat ou busque
        </Text>
      </View>
      <AssigneeChips value={assignee} counts={counts} onChange={onAssignee} />
    </View>
  );
}

const LoginPreviewScreen = () => {
  const insets = useSafeAreaInsets();
  const tap = useHaptic('selection');
  const [activeTab, setActiveTab] = useState<HomeTab>('chats');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<InboxView>(DEFAULT_INBOX_VIEW);
  const [assignee, setAssignee] = useState<AssigneeFilter>('all');
  const filtersActive = !isDefaultView(view) || assignee !== 'all';

  const conversations = useMemo(
    () =>
      MOCK_CONVERSATIONS.filter(item => conversationMatchesInbox(item, view, assignee)).map(
        mockToChatsRow,
      ),
    [assignee, view],
  );

  const counts = useMemo(
    () => ({
      all: MOCK_CONVERSATIONS.filter(item => conversationMatchesInbox(item, view, 'all')).length,
      mine: MOCK_CONVERSATIONS.filter(item => conversationMatchesInbox(item, view, 'mine')).length,
      unassigned: MOCK_CONVERSATIONS.filter(item =>
        conversationMatchesInbox(item, view, 'unassigned'),
      ).length,
    }),
    [view],
  );

  const caption = isDefaultView(view) ? null : inboxViewTitle(view);

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: CANVAS, paddingTop: insets.top }]}>
      {activeTab === 'chats' ? (
        <View style={tailwind.style('flex-row items-center justify-between px-4 pt-1 pb-1')}>
          <View>
            <CircleAction
              label="Filtros"
              onPress={() => {
                tap?.();
                setFiltersOpen(true);
              }}>
              <MenuDotsGlyph color={INK} />
            </CircleAction>
            {filtersActive ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: FILTER_DOT,
                  height: FILTER_DOT,
                  borderRadius: FILTER_DOT / 2,
                  backgroundColor: FOREST,
                  borderWidth: 1.5,
                  borderColor: CANVAS,
                }}
              />
            ) : null}
          </View>
          <View style={tailwind.style('flex-row items-center')}>
            <CircleAction label="Câmera">
              <CameraGlyph color={INK} />
            </CircleAction>
            <View style={tailwind.style('w-2.5')} />
            <CircleAction label="Nova conversa" filled>
              <PlusGlyph color={INK} />
            </CircleAction>
          </View>
        </View>
      ) : (
        <View style={{ height: ACTION_SIZE + 8 }} />
      )}

      {activeTab === 'chats' ? (
        <FlashList
          data={conversations}
          renderItem={renderConversation}
          keyExtractor={item => item.id}
          ListHeaderComponent={
            <ChatsListHeader
              caption={caption}
              captionDot={inboxViewDot(view)}
              assignee={assignee}
              counts={counts}
              onAssignee={next => {
                tap?.();
                setAssignee(next);
              }}
            />
          }
          ListEmptyComponent={<EmptyConversations />}
          contentContainerStyle={{
            paddingBottom: insets.bottom + CHATS_TAB_BAR_HEIGHT + 24,
          }}
        />
      ) : (
        <View style={tailwind.style('flex-1 px-4')}>
          <Text
            style={[
              tailwind.style('font-inter-semibold-20'),
              { color: INK, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
            ]}>
            {TITLES[activeTab]}
          </Text>
        </View>
      )}

      <InboxSheet
        visible={filtersOpen && activeTab === 'chats'}
        view={view}
        onClose={() => setFiltersOpen(false)}
        onSelect={next => {
          tap?.();
          setView(next);
          setFiltersOpen(false);
        }}
      />
      <ChatsTabBar
        activeTab={activeTab}
        onChange={tab => {
          setActiveTab(tab);
          setFiltersOpen(false);
        }}
        bottomInset={insets.bottom}
      />
    </View>
  );
};

export default LoginPreviewScreen;
