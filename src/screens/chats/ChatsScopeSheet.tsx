import React, { type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { useSheetPalette } from '@/screens/chats/chatsPalette';
import { CrmCircleButton } from '@/screens/crm/components/CrmCircleButton';
import {
  ChatIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  CloseIcon,
} from '@/screens/crm/components/crmIcons';
import { CrmButton, ScalePressable } from '@/screens/crm/components/crmUi';
import { AccountMark } from '@/screens/settings/account-switcher/AccountMark';
import { AccountRows } from '@/screens/settings/account-switcher/AccountRows';
import { BadgeCheckIcon } from '@/svg-icons/common/BadgeCheck';
import type { Account } from '@/types/Account';

import {
  type ConversationScope,
  EMPTY_SCOPE,
  type FilterChannel,
  type FilterLabel,
  toggleScopeLabel,
} from './conversationListFilters';

const SIDE_PADDING = 16;
const TITLE_MIN_HEIGHT = 44;
const ACCOUNT_AVATAR = 32;
const PILL_HEIGHT = 40;
const LABEL_DOT = 8;
const ROW_HEIGHT = 56;
const ROW_RADIUS = 16;
const ROW_GAP = 8;
const ROW_ICON_TILE = 36;
const SELECTION_MARK = 22;
const OFFICIAL_BADGE_SIZE = 15;
const OFFICIAL_BADGE_LIGHT = '#2563EB';
const OFFICIAL_BADGE_DARK = '#60A5FA';
const LIST_MAX_SCREEN_SHARE = 0.42;
const BOTTOM_GAP = 16;
const SECTION_INK = '#444444';
const ROW_LINE = '#ECECF0';
const SELECTED_FILL_LIGHT = 'rgba(8, 63, 58, 0.08)';
const SELECTED_FILL_DARK = 'rgba(112, 242, 80, 0.1)';

function SectionTitle({ title }: { title: string }) {
  const palette = useSheetPalette();
  return (
    <Text
      style={{
        marginTop: 20,
        marginBottom: 8,
        paddingHorizontal: SIDE_PADDING + 4,
        color: palette.isDark ? palette.muted : SECTION_INK,
        fontSize: 12,
        lineHeight: 16,
        letterSpacing: 0.4,
        textTransform: 'uppercase',
        fontFamily: 'Inter-600-20',
      }}>
      {title}
    </Text>
  );
}

function LabelPill({
  label,
  selected,
  onPress,
}: {
  label: FilterLabel;
  selected: boolean;
  onPress: () => void;
}) {
  const palette = useSheetPalette();
  return (
    <ScalePressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={`scope-label-${label.id}`}
      hitSlop={2}
      onPress={onPress}
      style={{
        height: PILL_HEIGHT,
        paddingHorizontal: 14,
        borderRadius: PILL_HEIGHT / 2,
        backgroundColor: selected ? palette.ink : palette.field,
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      <View
        style={{
          width: LABEL_DOT,
          height: LABEL_DOT,
          borderRadius: LABEL_DOT / 2,
          marginRight: 8,
          backgroundColor: label.color,
        }}
      />
      <Text
        maxFontSizeMultiplier={1.2}
        style={{
          color: selected ? palette.canvas : palette.ink,
          fontSize: 14,
          lineHeight: 20,
          fontFamily: 'Inter-500-24',
        }}>
        {label.name}
      </Text>
    </ScalePressable>
  );
}

function SelectionMark({ selected }: { selected: boolean }) {
  const palette = useSheetPalette();
  return (
    <View
      style={{
        width: SELECTION_MARK,
        height: SELECTION_MARK,
        borderRadius: SELECTION_MARK / 2,
        borderWidth: selected ? 0 : 1.5,
        borderColor: palette.line,
        backgroundColor: selected ? palette.check : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {selected ? <CheckIcon color={palette.canvas} size={14} /> : null}
    </View>
  );
}

function ChannelCard({
  name,
  icon,
  official = false,
  selected,
  testID,
  onPress,
}: {
  name: string;
  icon: ReactNode;
  official?: boolean;
  selected: boolean;
  testID: string;
  onPress: () => void;
}) {
  const palette = useSheetPalette();
  const selectedFill = palette.isDark ? SELECTED_FILL_DARK : SELECTED_FILL_LIGHT;
  const line = palette.isDark ? palette.hairline : ROW_LINE;
  return (
    <ScalePressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      onPress={onPress}
      style={{
        minHeight: ROW_HEIGHT,
        paddingHorizontal: 12,
        borderRadius: ROW_RADIUS,
        borderWidth: 1,
        borderColor: selected ? palette.check : line,
        backgroundColor: selected ? selectedFill : palette.canvas,
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      <View
        style={{
          width: ROW_ICON_TILE,
          height: ROW_ICON_TILE,
          borderRadius: ROW_ICON_TILE / 3,
          marginRight: 12,
          backgroundColor: selected ? palette.canvas : palette.field,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {icon}
      </View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        <Text
          numberOfLines={1}
          style={{
            flexShrink: 1,
            color: palette.ink,
            fontSize: 15,
            lineHeight: 20,
            fontFamily: 'Inter-600-20',
          }}>
          {name}
        </Text>
        {official ? (
          <View style={{ marginLeft: 4 }}>
            <BadgeCheckIcon
              size={OFFICIAL_BADGE_SIZE}
              color={palette.isDark ? OFFICIAL_BADGE_DARK : OFFICIAL_BADGE_LIGHT}
            />
          </View>
        ) : null}
      </View>
      <View style={{ marginLeft: 12 }}>
        <SelectionMark selected={selected} />
      </View>
    </ScalePressable>
  );
}

export function ChatsScopeSheet({
  sheetRef,
  accountName,
  workspaces,
  activeAccountId,
  channels,
  labels,
  scope,
  onApply,
  onPickAccount,
  onManage,
}: {
  sheetRef: React.RefObject<SheetRef | null>;
  accountName: string;
  workspaces: Account[];
  activeAccountId?: number;
  channels: readonly FilterChannel[];
  labels: readonly FilterLabel[];
  scope: ConversationScope;
  onApply: (next: ConversationScope) => void;
  onPickAccount: (account: Account) => void;
  onManage: () => void;
}) {
  const palette = useSheetPalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [draft, setDraft] = useState(scope);
  const [choosingAccount, setChoosingAccount] = useState(false);

  useEffect(() => {
    setDraft(scope);
    setChoosingAccount(false);
  }, [scope, activeAccountId]);

  const hasManyAccounts = workspaces.length > 1;
  const hasManyChannels = channels.length > 1;
  const hasScopeChoices = hasManyChannels || labels.length > 0;
  const showAccounts = hasManyAccounts && (choosingAccount || !hasScopeChoices);
  const listMaxHeight = Math.round(height * LIST_MAX_SCREEN_SHARE);

  const close = () => sheetRef.current?.dismiss();
  const pickChannel = (channelId: string | null) =>
    setDraft(current => ({ ...current, channelId }));

  const accountTitle = (
    <>
      <AccountMark
        name={accountName}
        size={ACCOUNT_AVATAR}
        fill={palette.field}
        ink={palette.ink}
      />
      <Text
        numberOfLines={1}
        style={{
          flexShrink: 1,
          marginLeft: 10,
          marginRight: 6,
          color: palette.ink,
          fontSize: 18,
          lineHeight: 24,
          fontFamily: 'Inter-600-20',
        }}>
        {accountName}
      </Text>
    </>
  );
  const accountTitleStyle = {
    flexShrink: 1,
    minHeight: TITLE_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
  } as const;

  const scopeTitle = hasManyAccounts ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${accountName}, ${i18n.t('CHATS_SCOPE.SWITCH_ACCOUNT')}`}
      testID="scope-switch-account"
      onPress={() => setChoosingAccount(true)}
      style={accountTitleStyle}>
      {accountTitle}
      <ChevronDownIcon color={palette.ink} size={16} />
    </Pressable>
  ) : (
    <View style={accountTitleStyle}>{accountTitle}</View>
  );

  const accountsTitle = (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
      {hasScopeChoices ? (
        <View style={{ marginRight: 12 }}>
          <CrmCircleButton
            label={i18n.t('CHATS_SCOPE.BACK')}
            testID="scope-back"
            onPress={() => setChoosingAccount(false)}
            icon={<ChevronLeftIcon color={palette.ink} size={20} />}
          />
        </View>
      ) : null}
      <Text
        style={{
          flex: 1,
          color: palette.ink,
          fontSize: 18,
          lineHeight: 24,
          fontFamily: 'Inter-600-20',
        }}>
        {i18n.t('CHATS_SCOPE.ACCOUNTS')}
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="account-sheet-manage"
        onPress={onManage}
        style={{ minHeight: TITLE_MIN_HEIGHT, paddingHorizontal: 12, justifyContent: 'center' }}>
        <Text style={{ color: palette.check, fontSize: 14, fontFamily: 'Inter-600-20' }}>
          {i18n.t('SETTINGS.ACCOUNTS_MANAGE')}
        </Text>
      </Pressable>
    </View>
  );

  const accountsBody = (
    <ScrollView nestedScrollEnabled style={{ maxHeight: listMaxHeight, marginTop: 8 }}>
      <AccountRows
        workspaces={workspaces}
        activeAccountId={activeAccountId}
        onPick={onPickAccount}
      />
    </ScrollView>
  );

  const scopeBody = (
    <>
      {labels.length > 0 ? (
        <>
          <SectionTitle title={i18n.t('CHATS_SCOPE.LABELS')} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: 8 }}>
            {labels.map(label => (
              <LabelPill
                key={label.id}
                label={label}
                selected={draft.labelIds.includes(label.id)}
                onPress={() => setDraft(current => toggleScopeLabel(current, label.id))}
              />
            ))}
          </ScrollView>
        </>
      ) : null}
      {hasManyChannels ? (
        <>
          <SectionTitle title={i18n.t('CHATS_SCOPE.CHANNELS')} />
          <ScrollView
            nestedScrollEnabled
            style={{ maxHeight: listMaxHeight }}
            contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: ROW_GAP }}>
            <ChannelCard
              name={i18n.t('CHATS_SCOPE.ALL_CHANNELS')}
              icon={<ChatIcon color={palette.ink} size={18} />}
              selected={draft.channelId === null}
              testID="scope-channel-all"
              onPress={() => pickChannel(null)}
            />
            {channels.map(channel => (
              <ChannelCard
                key={channel.id}
                name={channel.name}
                icon={
                  <FilterChannelIcon channelType={channel.channelType} medium={channel.medium} />
                }
                official={channel.officialWhatsAppApi}
                selected={draft.channelId === channel.id}
                testID={`scope-channel-${channel.id}`}
                onPress={() => pickChannel(channel.id)}
              />
            ))}
          </ScrollView>
        </>
      ) : null}
      <View
        style={{
          marginTop: 16,
          paddingHorizontal: SIDE_PADDING,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <Pressable
          accessibilityRole="button"
          testID="scope-clear"
          onPress={() => setDraft({ ...EMPTY_SCOPE, unattended: draft.unattended })}
          style={{ height: 48, paddingHorizontal: 18, justifyContent: 'center' }}>
          <Text style={{ color: palette.muted, fontSize: 15, fontFamily: 'Inter-600-20' }}>
            {i18n.t('CHATS_SCOPE.CLEAR')}
          </Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <CrmButton
            testID="scope-apply"
            label={i18n.t('CHATS_SCOPE.APPLY')}
            onPress={() => {
              onApply(draft);
              close();
            }}
          />
        </View>
      </View>
    </>
  );

  return (
    <Sheet
      ref={sheetRef}
      name="chats-scope"
      autoSize
      onDismiss={() => {
        setDraft(scope);
        setChoosingAccount(false);
      }}>
      <View style={{ paddingBottom: Math.max(insets.bottom, BOTTOM_GAP) }}>
        <View
          style={{
            paddingHorizontal: SIDE_PADDING,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}>
          {showAccounts ? accountsTitle : scopeTitle}
          <CrmCircleButton
            label={i18n.t('CHATS_SCOPE.CLOSE')}
            testID="scope-close"
            onPress={close}
            icon={<CloseIcon color={palette.ink} size={20} />}
          />
        </View>
        {showAccounts ? accountsBody : scopeBody}
      </View>
    </Sheet>
  );
}
