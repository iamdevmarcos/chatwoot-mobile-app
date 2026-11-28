import React, { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tailwind } from '@/theme';

import { ChatsTabBar, CHATS_TAB_BAR_HEIGHT, HomeTab } from './login-preview/ChatsTabBar';
import { ConversationRow } from './login-preview/ConversationRow';
import { CameraGlyph, MenuDotsGlyph, PlusGlyph, SearchGlyph } from './login-preview/glyphs';
import { LiquidGlass, liquidGlassEnabled } from './login-preview/LiquidGlass';
import { MOCK_CONVERSATIONS, MockConversation } from './login-preview/mockConversations';

const CANVAS = '#FFFFFF';
const INK = '#0C0C0C';
const NEON = '#70F250';
const FIELD = '#F2F2F7';
const ICON_MUTED = '#8E8E93';
const CIRCLE_BORDER = '#E4E4E4';
const ACTION_SIZE = 36;

const TITLES: Record<HomeTab, string> = {
  updates: 'Atualizações',
  calls: 'Chamadas',
  communities: 'Comunidades',
  chats: 'Conversas',
  you: 'Você',
};

function renderConversation({ item }: { item: MockConversation }) {
  return <ConversationRow conversation={item} />;
}

function CircleAction({
  label,
  filled,
  children,
}: {
  label: string;
  filled?: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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

const LoginPreviewScreen = () => {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<HomeTab>('chats');

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: CANVAS, paddingTop: insets.top }]}>
      {activeTab === 'chats' ? (
        <View style={tailwind.style('flex-row items-center justify-between px-4 pt-1 pb-1')}>
          <CircleAction label="Mais opções">
            <MenuDotsGlyph color={INK} />
          </CircleAction>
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
          data={MOCK_CONVERSATIONS}
          renderItem={renderConversation}
          keyExtractor={item => item.id}
          ListHeaderComponent={
            <View>
              <Text
                style={[
                  tailwind.style('font-inter-semibold-20 px-4'),
                  { color: INK, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
                ]}>
                {TITLES.chats}
              </Text>
              <View
                style={{
                  marginHorizontal: 16,
                  marginTop: 10,
                  marginBottom: 6,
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
            </View>
          }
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

      <ChatsTabBar activeTab={activeTab} onChange={setActiveTab} bottomInset={insets.bottom} />
    </View>
  );
};

export default LoginPreviewScreen;
