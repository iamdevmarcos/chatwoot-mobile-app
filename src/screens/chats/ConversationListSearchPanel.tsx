import React from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';

import { CONVERSATION_SEARCH_SKELETON_COUNT, ConversationListSkeleton } from '@/components-next';
import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { CountChips } from '@/screens/auth/login-preview/AssigneeChips';
import { SearchGlyph } from '@/screens/auth/login-preview/glyphs';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { SectionCard } from '@/screens/crm/components/OpportunityParts';
import {
  handleContactPress,
  handleConversationPress,
  handleMessagePress,
} from '@/screens/search/utils/handlers';
import type { SearchItem, SearchSectionType } from '@/store/search/searchTypes';
import { useTailwind } from '@/theme/useTailwind';
import type { Contact, Conversation, Message } from '@/types';

import {
  SEARCH_PREVIEW_LIMIT,
  SEARCH_RESULT_ORDER,
  SEARCH_TABS,
  searchCountLabel,
  type SearchTab,
} from './searchResultModel';
import { ContactResultRow, ConversationResultRow, MessageResultRow } from './SearchResultRows';
import type { useConversationListSearch } from './useConversationListSearch';

type SearchState = ReturnType<typeof useConversationListSearch>;

const CLEAR_HIT_SLOP = 14;

const tabLabel = (tab: SearchTab) => i18n.t(`SEARCH.TABS.${tab.toUpperCase()}`);

export function ConversationSearchField({
  value,
  onChangeText,
  onFocus,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onFocus?: () => void;
}) {
  const palette = useChatsPalette();

  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 12,
        minHeight: 40,
        borderRadius: 12,
        backgroundColor: palette.field,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
      }}>
      <SearchGlyph color={palette.muted} size={16} />
      <TextInput
        testID="conversation-search"
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        placeholder={i18n.t('SEARCH.FIELD_PLACEHOLDER')}
        placeholderTextColor={palette.subtle}
        style={{
          flex: 1,
          marginLeft: 8,
          color: palette.ink,
          fontSize: 16,
          fontFamily: 'Inter-400-20',
          paddingVertical: 8,
        }}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t('SEARCH.CLEAR_SEARCH')}
          hitSlop={CLEAR_HIT_SLOP}
          onPress={() => onChangeText('')}>
          <Text style={{ color: palette.muted, fontFamily: 'Inter-600-20', fontSize: 14 }}>
            {i18n.t('SEARCH.CLEAR')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SearchTabs({
  tab,
  sections,
  onChange,
}: Pick<SearchState, 'tab' | 'sections'> & { onChange: (tab: SearchTab) => void }) {
  return (
    <CountChips
      dense
      value={tab}
      onChange={onChange}
      items={SEARCH_TABS.map(id => ({
        id,
        label: tabLabel(id),
        count: id === 'all' ? undefined : searchCountLabel(sections[id]),
      }))}
    />
  );
}

function SearchNotice({
  title,
  body,
  onPress,
}: {
  title: string;
  body: string;
  onPress?: () => void;
}) {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID="search-notice"
      accessibilityRole={onPress ? 'button' : 'text'}
      disabled={!onPress}
      onPress={onPress}
      style={tailwind.style('items-center px-10 py-16')}>
      <SearchGlyph color={palette.subtle} size={32} />
      <Text
        style={[
          tailwind.style('text-base font-inter-semibold-20 text-center mt-4'),
          { color: palette.ink },
        ]}>
        {title}
      </Text>
      <Text
        style={[
          tailwind.style('text-sm font-inter-normal-20 text-center mt-1.5'),
          { color: palette.muted },
        ]}>
        {body}
      </Text>
    </Pressable>
  );
}

function FallbackNotice({ query }: { query: string }) {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View
      testID="search-fallback"
      style={[
        tailwind.style('mx-4 mt-3 px-3.5 py-3 rounded-2xl'),
        { backgroundColor: palette.field },
      ]}>
      <Text style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
        {i18n.t('SEARCH.EMPTY_STATE_INBOX', { query })}
      </Text>
      <Text style={[tailwind.style('text-sm font-inter-semibold-20 mt-1'), { color: palette.ink }]}>
        {i18n.t('SEARCH.GLOBAL_RESULTS')}
      </Text>
    </View>
  );
}

export function ConversationSearchResults({
  text,
  tab,
  sections,
  isLoading,
  isCompleted,
  globalFallback,
  onOpenTab,
  loadMore,
  retry,
}: Omit<SearchState, 'setText' | 'setTab'> & { onOpenTab: (tab: SearchTab) => void }) {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const dispatch = useAppDispatch();
  const query = text.trim();
  const visible = (tab === 'all' ? SEARCH_RESULT_ORDER : [tab]).filter(
    id => sections[id].items.length > 0,
  );

  const renderRow = (id: SearchSectionType, item: SearchItem, index: number) => {
    const shared = { query, isFirst: index === 0 };
    if (id === 'contacts') {
      const contact = item as Contact;
      return (
        <ContactResultRow
          key={contact.id}
          {...shared}
          item={contact}
          onPress={() => void handleContactPress(navigation, contact, dispatch)}
        />
      );
    }
    if (id === 'messages') {
      const message = item as Message;
      return (
        <MessageResultRow
          key={message.id}
          {...shared}
          item={message}
          onPress={() => handleMessagePress(navigation, message)}
        />
      );
    }
    const conversation = item as Conversation;
    return (
      <ConversationResultRow
        key={conversation.id}
        {...shared}
        item={conversation}
        onPress={() => handleConversationPress(navigation, conversation)}
      />
    );
  };

  if (visible.length === 0) {
    const pending = tab === 'all' ? isLoading || !isCompleted : sections[tab].isLoading;
    if (pending) return <ConversationListSkeleton count={CONVERSATION_SEARCH_SKELETON_COUNT} />;
    const failed =
      tab === 'all'
        ? SEARCH_RESULT_ORDER.some(id => sections[id].hasError)
        : sections[tab].hasError;
    return failed ? (
      <SearchNotice
        title={i18n.t('SEARCH.ERROR_CANCELLED')}
        body={i18n.t('SEARCH.TAP_TO_RETRY')}
        onPress={retry}
      />
    ) : (
      <SearchNotice
        title={i18n.t('SEARCH.EMPTY_STATE_FULL', { query })}
        body={i18n.t('SEARCH.TRY_DIFFERENT')}
      />
    );
  }

  return (
    <View>
      {globalFallback ? <FallbackNotice query={query} /> : null}
      {visible.map(id => {
        const { items } = sections[id];
        const shown = tab === 'all' ? items.slice(0, SEARCH_PREVIEW_LIMIT) : items;
        const canExpand = shown.length < items.length;
        return (
          <SectionCard
            key={id}
            title={tabLabel(id)}
            action={canExpand ? i18n.t('SEARCH.VIEW_MORE') : undefined}
            onAction={canExpand ? () => onOpenTab(id) : undefined}>
            {shown.map((item, index) => renderRow(id, item, index))}
          </SectionCard>
        );
      })}
      {tab !== 'all' && sections[tab].isLoading ? (
        <ActivityIndicator style={tailwind.style('py-5')} color={palette.muted} />
      ) : null}
      {tab !== 'all' && sections[tab].hasMore && !sections[tab].isLoading ? (
        <Pressable
          testID="search-load-more"
          accessibilityRole="button"
          onPress={loadMore}
          style={tailwind.style('min-h-[44px] mt-2 items-center justify-center')}>
          <Text
            style={[tailwind.style('text-sm font-inter-semibold-20'), { color: palette.check }]}>
            {i18n.t(sections[tab].hasError ? 'SEARCH.TAP_TO_RETRY' : 'SEARCH.LOAD_MORE')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
