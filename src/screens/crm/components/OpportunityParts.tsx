import { useTailwind } from '@/theme/useTailwind';
import React, { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { formatStamp } from '@/screens/chat-screen/side-panels/sidePanelLogic';

import type { OpportunityConversation, OpportunityEvent } from '../crmTypes';
import { ChevronDownIcon, ChevronRightIcon } from './crmIcons';
import { CRM_TONES, ScalePressable } from './crmUi';

const TIMELINE_DOT = 8;

export const StagePill = ({
  name,
  color,
  onPress,
}: {
  name: string;
  color: string;
  onPress?: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID="crm-stage-pill"
      accessibilityRole="button"
      accessibilityLabel={i18n.t('CRM.CHANGE_STAGE', { stage: name })}
      disabled={!onPress}
      onPress={onPress}
      style={[
        tailwind.style('flex-row items-center self-start h-8 pl-3 pr-2 rounded-full'),
        { backgroundColor: palette.field },
      ]}>
      <View style={[tailwind.style('w-2 h-2 rounded-full mr-2'), { backgroundColor: color }]} />
      <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
        {name}
      </Text>
      {onPress ? (
        <View style={tailwind.style('ml-1')}>
          <ChevronDownIcon color={palette.muted} size={14} />
        </View>
      ) : null}
    </Pressable>
  );
};

export const QuickAction = ({
  label,
  icon,
  onPress,
  primary,
  disabled,
  testID,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <ScalePressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[tailwind.style('flex-1 items-center'), { opacity: disabled ? 0.4 : 1 }]}>
      <View
        style={[
          tailwind.style('w-14 h-14 rounded-full items-center justify-center'),
          { backgroundColor: primary ? CRM_TONES.neon : palette.field },
        ]}>
        {icon}
      </View>
      <Text
        numberOfLines={1}
        style={[tailwind.style('text-xs font-inter-medium-24 mt-1.5'), { color: palette.ink }]}>
        {label}
      </Text>
    </ScalePressable>
  );
};

export const OutcomeButton = ({
  label,
  icon,
  tone,
  onPress,
  testID,
}: {
  label: string;
  icon: ReactNode;
  tone: 'won' | 'lost';
  onPress: () => void;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const ink = tone === 'won' ? CRM_TONES.success : CRM_TONES.error;
  const fill = tone === 'won' ? CRM_TONES.successTint : CRM_TONES.errorTint;
  return (
    <ScalePressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={[
        tailwind.style('flex-1 h-12 rounded-full flex-row items-center justify-center'),
        { backgroundColor: fill },
      ]}>
      {icon}
      <Text style={[tailwind.style('text-base font-inter-medium-24 ml-1.5'), { color: ink }]}>
        {label}
      </Text>
    </ScalePressable>
  );
};

export const SectionCard = ({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('mx-4 mt-6')}>
      <View style={tailwind.style('flex-row items-center justify-between mb-2 px-1')}>
        <Text
          style={[
            tailwind.style('text-xs font-inter-semibold-20 tracking-wide uppercase'),
            { color: palette.subtle },
          ]}>
          {title}
        </Text>
        {action && onAction ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={onAction}
            style={tailwind.style('min-h-[32px] justify-center')}>
            <Text
              style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.check }]}>
              {action}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View
        style={[
          tailwind.style('rounded-[20px] overflow-hidden'),
          { borderColor: palette.hairline, borderWidth: 1, backgroundColor: palette.canvas },
        ]}>
        {children}
      </View>
    </View>
  );
};

export const DetailRow = ({
  label,
  value,
  onPress,
  last,
}: {
  label: string;
  value: string;
  onPress?: () => void;
  last?: boolean;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        tailwind.style('flex-row items-center px-4 min-h-[52px]'),
        {
          backgroundColor: pressed ? palette.pressed : 'transparent',
          borderBottomColor: palette.hairline,
          borderBottomWidth: last ? 0 : 1,
        },
      ]}>
      <Text style={[tailwind.style('text-sm font-inter-normal-20 w-28'), { color: palette.muted }]}>
        {label}
      </Text>
      <Text
        numberOfLines={1}
        style={[
          tailwind.style('flex-1 text-base font-inter-normal-20 text-right'),
          { color: value ? palette.ink : palette.subtle },
        ]}>
        {value || i18n.t('CRM.EMPTY_FIELD')}
      </Text>
    </Pressable>
  );
};

export const ConversationRow = ({
  conversation,
  last,
  onPress,
}: {
  conversation: OpportunityConversation;
  last: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const meta = [`#${conversation.displayId}`, conversation.assigneeName]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      testID="crm-conversation-row"
      accessibilityRole="button"
      accessibilityLabel={i18n.t('CRM.OPEN_CONVERSATION', {
        inbox: conversation.inboxName || i18n.t('CRM.CONVERSATION'),
      })}
      onPress={onPress}
      style={({ pressed }) => [
        tailwind.style('flex-row items-center px-4 min-h-[60px] py-2'),
        {
          backgroundColor: pressed ? palette.pressed : 'transparent',
          borderBottomColor: palette.hairline,
          borderBottomWidth: last ? 0 : 1,
        },
      ]}>
      <View style={tailwind.style('flex-1')}>
        <View style={tailwind.style('flex-row items-center')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-base font-inter-medium-24'),
              { color: palette.ink, flexShrink: 1 },
            ]}>
            {conversation.inboxName || i18n.t('CRM.CONVERSATION')}
          </Text>
          {conversation.primary ? (
            <View
              style={[
                tailwind.style('ml-2 px-2 h-5 rounded-full justify-center'),
                { backgroundColor: CRM_TONES.neonTint },
              ]}>
              <Text
                style={[
                  tailwind.style('text-[11px] font-inter-medium-24'),
                  { color: palette.ink },
                ]}>
                {i18n.t('CRM.PRIMARY')}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={[tailwind.style('text-xs font-inter-normal-20 mt-0.5'), { color: palette.muted }]}>
          {meta}
        </Text>
      </View>
      <ChevronRightIcon color={palette.subtle} size={18} />
    </Pressable>
  );
};

export const Timeline = ({ events }: { events: OpportunityEvent[] }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('px-4 pt-4 pb-1')}>
      {events.map((event, index) => {
        const last = index === events.length - 1;
        return (
          <View key={event.id} style={tailwind.style('flex-row')}>
            <View style={tailwind.style('items-center mr-3')}>
              <View
                style={{
                  width: TIMELINE_DOT,
                  height: TIMELINE_DOT,
                  borderRadius: TIMELINE_DOT,
                  marginTop: 6,
                  backgroundColor: index === 0 ? palette.check : palette.hairline,
                }}
              />
              {last ? null : (
                <View
                  style={[tailwind.style('flex-1 w-px'), { backgroundColor: palette.hairline }]}
                />
              )}
            </View>
            <View style={tailwind.style('flex-1 pb-4')}>
              <Text
                style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.ink }]}>
                {event.content || event.eventType}
              </Text>
              <Text
                style={[
                  tailwind.style('text-xs font-inter-normal-20 mt-0.5'),
                  { color: palette.subtle },
                ]}>
                {[event.userName, formatStamp(event.createdAt)].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};
