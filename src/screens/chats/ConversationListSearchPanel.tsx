import React, { useMemo } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';

import { CONVERSATION_SEARCH_SKELETON_COUNT, ConversationListSkeleton } from '@/components-next';
import { useAppDispatch } from '@/hooks';
import { SearchGlyph } from '@/screens/auth/login-preview/glyphs';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { SEARCH_SECTIONS } from '@/screens/search/config';
import { createRenderItem } from '@/screens/search/utils/renderItem';
import i18n from '@/i18n';
import type { SearchItem, SearchSectionType } from '@/store/search/searchTypes';

import { useConversationListSearch } from './useConversationListSearch';

type SearchState = ReturnType<typeof useConversationListSearch>;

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
        placeholder="Buscar conversas, contatos e mensagens"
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
          accessibilityLabel="Limpar busca"
          onPress={() => onChangeText('')}>
          <Text style={{ color: palette.muted, fontFamily: 'Inter-600-20', fontSize: 14 }}>
            Limpar
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ConversationSearchResults({
  text,
  sections,
  isLoading,
  isCompleted,
  globalFallback,
}: Pick<SearchState, 'text' | 'sections' | 'isLoading' | 'isCompleted' | 'globalFallback'>) {
  const palette = useChatsPalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const dispatch = useAppDispatch();
  const trimmed = text.trim();

  const allSectionsData = useMemo(() => {
    const data = {} as Record<SearchSectionType, SearchItem[]>;
    SEARCH_SECTIONS.forEach(section => {
      data[section.id] = sections[section.id]?.items ?? [];
    });
    return data;
  }, [sections]);

  const renderItem = useMemo(
    () => createRenderItem(trimmed, allSectionsData, navigation, dispatch),
    [allSectionsData, dispatch, navigation, trimmed],
  );

  const total = SEARCH_SECTIONS.reduce(
    (count, section) => count + (sections[section.id]?.items.length ?? 0),
    0,
  );

  return (
    <View>
      {globalFallback ? (
        <Text
          style={{
            marginHorizontal: 20,
            marginBottom: 12,
            color: palette.muted,
            fontSize: 13,
            lineHeight: 18,
            textAlign: 'center',
            fontFamily: 'Inter-400-20',
          }}>
          Nada neste canal. Mostrando resultados de todas as conversas.
        </Text>
      ) : null}
      {isLoading && total === 0 ? (
        <ConversationListSkeleton count={CONVERSATION_SEARCH_SKELETON_COUNT} />
      ) : null}
      {SEARCH_SECTIONS.map(section => {
        const items = sections[section.id]?.items ?? [];
        if (items.length === 0) {
          return null;
        }
        return (
          <View key={section.id} style={{ marginBottom: 16 }}>
            <Text
              style={{
                marginLeft: 20,
                marginBottom: 6,
                color: palette.subtle,
                fontSize: 11,
                letterSpacing: 0.6,
                fontFamily: 'Inter-600-20',
              }}>
              {i18n.t(section.labelKey).toUpperCase()}
            </Text>
            {items.map((item, index) => (
              <View key={String(section.getItemId(item))}>
                {renderItem(item, section.id, index === items.length - 1)}
              </View>
            ))}
          </View>
        );
      })}
      {isCompleted && !isLoading && total === 0 ? (
        <Text
          style={{
            marginTop: 32,
            textAlign: 'center',
            color: palette.muted,
            fontSize: 14,
            fontFamily: 'Inter-400-20',
          }}>
          Nenhum resultado para “{trimmed}”
        </Text>
      ) : null}
    </View>
  );
}
