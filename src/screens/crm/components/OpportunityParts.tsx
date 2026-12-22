import { useTailwind } from '@/theme/useTailwind';
import React, { type ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import type { OpportunityConversation, OpportunityEvent } from '../crmTypes';
import { avatarTone, initialsOf, shortStamp } from '../opportunityFace';
import { ChatIcon, ChevronDownIcon, ChevronRightIcon } from './crmIcons';
import { CRM_TONES, ScalePressable } from './crmUi';

const TIMELINE_DOT = 10;
const CARD_LINE = '#ECECF0';
const DASH = '#B9BCC4';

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
        tailwind.style('flex-row items-center self-start h-9 pl-3 pr-2.5 rounded-full'),
        { backgroundColor: palette.field },
      ]}>
      <View style={[tailwind.style('w-2 h-2 rounded-full mr-1.5'), { backgroundColor: color }]} />
      <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
        {name}
      </Text>
      {onPress ? (
        <View style={tailwind.style('ml-1.5')}>
          <ChevronDownIcon color={palette.ink} size={16} />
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
      style={[
        tailwind.style('flex-1 h-[76px] rounded-[18px] items-center justify-center'),
        {
          backgroundColor: primary ? CRM_TONES.neon : palette.field,
          opacity: disabled ? 0.4 : 1,
          gap: 6,
        },
      ]}>
      {icon}
      <Text
        numberOfLines={1}
        style={[
          tailwind.style('text-cxs font-inter-medium-24'),
          { color: primary ? CRM_TONES.neonInk : palette.ink },
        ]}>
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
  plain = false,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  plain?: boolean;
  children: ReactNode;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('mx-4 mt-5')}>
      <View style={tailwind.style('flex-row items-center justify-between mb-2 px-1')}>
        <Text
          style={[
            tailwind.style('text-xs font-inter-semibold-20 uppercase'),
            { color: palette.isDark ? palette.muted : '#444444' },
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
              style={[
                tailwind.style('text-sm font-inter-semibold-20'),
                { color: palette.isDark ? palette.check : CRM_TONES.success },
              ]}>
              {action}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {plain ? (
        children
      ) : (
        <View
          style={[
            tailwind.style('rounded-[20px] overflow-hidden'),
            {
              borderColor: palette.isDark ? palette.hairline : CARD_LINE,
              borderWidth: 1,
              backgroundColor: palette.canvas,
            },
          ]}>
          {children}
        </View>
      )}
    </View>
  );
};

export const OpportunityAvatar = ({
  name,
  seed,
  size,
  style,
}: {
  name: string;
  seed: number;
  size: number;
  style?: StyleProp<ViewStyle>;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const tone = avatarTone(seed, palette.isDark);
  return (
    <View
      style={[
        tailwind.style('rounded-full items-center justify-center'),
        { width: size, height: size, backgroundColor: tone?.background },
        style,
      ]}>
      <Text
        style={[
          tailwind.style('font-inter-semibold-20'),
          { color: tone?.color, fontSize: Math.round(size * 0.36) },
        ]}>
        {initialsOf(name)}
      </Text>
    </View>
  );
};

export const DetailFields = ({
  items,
  onPress,
}: {
  items: { label: string; value: string }[];
  onPress?: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const filled = items.filter(item => item.value);
  const missing = items.filter(item => !item.value);
  const chipInk = palette.isDark ? palette.ink : '#333333';
  const dash = palette.isDark ? palette.line : DASH;
  return (
    <View style={tailwind.style('p-3.5')}>
      {filled.length === 0 ? (
        <Text
          style={[
            tailwind.style(
              onPress && missing.length
                ? 'text-sm font-inter-normal-20 mb-2.5'
                : 'text-sm font-inter-normal-20',
            ),
            { color: palette.muted },
          ]}>
          {i18n.t('CRM.DETAILS_EMPTY')}
        </Text>
      ) : (
        filled.map(item => (
          <Pressable
            key={item.label}
            accessibilityRole={onPress ? 'button' : undefined}
            disabled={!onPress}
            onPress={onPress}
            style={tailwind.style('flex-row items-center min-h-[36px]')}>
            <Text
              style={[
                tailwind.style('text-sm font-inter-normal-20 mr-3'),
                { color: palette.muted },
              ]}>
              {item.label}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('flex-1 text-sm font-inter-medium-24 text-right'),
                { color: palette.ink },
              ]}>
              {item.value}
            </Text>
          </Pressable>
        ))
      )}
      {onPress && missing.length > 0 ? (
        <View
          style={tailwind.style(
            filled.length ? 'flex-row flex-wrap gap-2 mt-2' : 'flex-row flex-wrap gap-2',
          )}>
          {missing.map(item => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={onPress}
              style={[
                tailwind.style('h-9 px-3.5 rounded-full items-center justify-center'),
                { borderWidth: 1, borderStyle: 'dashed', borderColor: dash },
              ]}>
              <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: chipInk }]}>
                + {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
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
        tailwind.style('flex-row items-center px-3.5 py-3'),
        {
          backgroundColor: pressed ? palette.pressed : 'transparent',
          borderBottomColor: palette.hairline,
          borderBottomWidth: last ? 0 : 1,
        },
      ]}>
      <View
        style={[
          tailwind.style('w-10 h-10 rounded-xl items-center justify-center mr-3'),
          { backgroundColor: palette.field },
        ]}>
        <ChatIcon color={palette.ink} size={22} />
      </View>
      <View style={tailwind.style('flex-1 min-w-0')}>
        <View style={tailwind.style('flex-row items-center')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-md font-inter-semibold-20'),
              { color: palette.ink, flexShrink: 1 },
            ]}>
            {conversation.inboxName || i18n.t('CRM.CONVERSATION')}
          </Text>
          {conversation.primary ? (
            <View
              style={[
                tailwind.style('ml-2 px-2 h-[22px] rounded-full justify-center'),
                { backgroundColor: CRM_TONES.successTint },
              ]}>
              <Text
                style={[
                  tailwind.style('text-xs font-inter-semibold-20'),
                  { color: CRM_TONES.success },
                ]}>
                {i18n.t('CRM.PRIMARY')}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('text-cxs font-inter-normal-20 mt-0.5'),
            { color: palette.muted },
          ]}>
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
  const locale = i18n.locale.replace('_', '-');
  const idleDot = palette.isDark ? palette.subtle : '#C9CBD2';
  return (
    <View style={tailwind.style('px-3.5 py-4')}>
      {events.map((event, index) => (
        <View
          key={event.id}
          style={tailwind.style(index === events.length - 1 ? 'flex-row' : 'flex-row mb-4')}>
          <View
            style={{
              width: TIMELINE_DOT,
              height: TIMELINE_DOT,
              borderRadius: TIMELINE_DOT,
              marginTop: 5,
              marginRight: 12,
              backgroundColor: index === 0 ? CRM_TONES.success : idleDot,
            }}
          />
          <View style={tailwind.style('flex-1')}>
            <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
              {event.content || event.eventType}
            </Text>
            <Text
              style={[
                tailwind.style('text-cxs font-inter-normal-20 mt-px'),
                { color: palette.muted },
              ]}>
              {[event.userName, shortStamp(event.createdAt, locale, ', ')]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};
