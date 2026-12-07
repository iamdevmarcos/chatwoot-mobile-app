import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import i18n from '@/i18n';
import { useAppDispatch } from '@/hooks';
import { closeReplyWindow } from '@/store/conversation/conversationSlice';
import { useTailwind } from '@/theme/useTailwind';
import {
  describeReplyWindow,
  type ReplyWindowCopy,
  type ReplyWindowTone,
} from '@/utils/replyWindow';

const replyWindowCopy = (): ReplyWindowCopy => ({
  unit: (unit, count) => i18n.t(`CONVERSATION.REPLY_WINDOW.${unit.toUpperCase()}`, { count }),
  today: (remaining, time) => i18n.t('CONVERSATION.REPLY_WINDOW.TODAY', { remaining, time }),
  otherDay: (remaining, date, time) =>
    i18n.t('CONVERSATION.REPLY_WINDOW.OTHER_DAY', { remaining, date, time }),
});

const chipColors = (tone: ReplyWindowTone, isDark: boolean) => {
  if (tone === 'urgent') {
    return { background: '#3D1512', border: '#9B3A33', text: '#FF9A90' };
  }
  if (isDark) {
    return { background: '#1C1C1C', border: '#333333', text: '#A8A8A8' };
  }
  return { background: '#FFFFFF', border: '#CFC9BD', text: '#3B3B3B' };
};

const cardColors = (isDark: boolean) =>
  isDark
    ? { background: '#1C1C1C', border: '#333333', label: '#A8A8A8', body: '#F2F2F2' }
    : { background: '#FFFFFF', border: '#D9D4CA', label: '#5F5F5F', body: '#1B1B1B' };

const AlarmIcon = ({ color }: { color: string }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={13} r={8} stroke={color} strokeWidth={2} />
    <Path
      d="M12 9v4l2.5 2M9 2h6"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const LockIcon = ({ color }: { color: string }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Rect x={5} y={11} width={14} height={9} rx={2} stroke={color} strokeWidth={2} />
    <Path
      d="M8 11V8a4 4 0 0 1 8 0v3"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const chipShell = {
  alignSelf: 'flex-start' as const,
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 6,
  height: 32,
  paddingHorizontal: 12,
  borderRadius: 16,
  borderWidth: 1,
};

type ReplyWindowCountdownProps = {
  conversationId: number;
  expiresAt: number;
  showLabel?: boolean;
};

export const ReplyWindowCountdown = ({
  conversationId,
  expiresAt,
  showLabel = true,
}: ReplyWindowCountdownProps) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const [now, setNow] = useState(() => Date.now());
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const described = describeReplyWindow(expiresAt, now, replyWindowCopy());

  useEffect(() => {
    if (described.remainingSeconds > 0) return;
    dispatch(closeReplyWindow(conversationId));
  }, [conversationId, described.remainingSeconds, dispatch]);

  if (!showLabel) return null;

  const colors = chipColors(described.tone, tailwind.isDark);
  const card = cardColors(tailwind.isDark);

  return (
    <View style={{ marginBottom: 4, zIndex: 40 }}>
      {detailOpen ? (
        <Animated.View
          entering={FadeIn.duration(220)}
          exiting={FadeOut.duration(140)}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 12,
            bottom: 40,
            maxWidth: 280,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 16,
            backgroundColor: card.background,
            borderWidth: 1,
            borderColor: card.border,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.18,
            shadowRadius: 24,
            elevation: 8,
          }}>
          <Text
            style={[tailwind.style('text-sm leading-5 font-inter-420-20'), { color: card.body }]}>
            {described.message}
          </Text>
        </Animated.View>
      ) : null}
      <Pressable
        onPress={() => setDetailOpen(open => !open)}
        accessibilityRole="button"
        accessibilityLabel={described.message}
        style={[
          chipShell,
          {
            marginLeft: 12,
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}>
        <AlarmIcon color={colors.text} />
        <Text
          style={[tailwind.style('text-[13px] font-inter-semibold-20'), { color: colors.text }]}>
          {described.shortLabel}
        </Text>
      </Pressable>
    </View>
  );
};

type ReplyWindowClosedProps = {
  onSendTemplate: () => void;
};

export const ReplyWindowClosed = ({ onSendTemplate }: ReplyWindowClosedProps) => {
  const tailwind = useTailwind();
  const colors = chipColors('urgent', tailwind.isDark);
  const card = cardColors(tailwind.isDark);

  return (
    <View style={tailwind.style('px-3 pb-2')}>
      <View
        accessibilityRole="text"
        style={[
          chipShell,
          { marginBottom: 8, backgroundColor: colors.background, borderColor: colors.border },
        ]}>
        <LockIcon color={colors.text} />
        <Text
          style={[tailwind.style('text-[13px] font-inter-semibold-20'), { color: colors.text }]}>
          {i18n.t('CONVERSATION.REPLY_WINDOW.CLOSED')}
        </Text>
      </View>
      <View
        style={{
          borderRadius: 20,
          borderWidth: 1,
          borderColor: card.border,
          backgroundColor: card.background,
          padding: 14,
          gap: 12,
        }}>
        <Text style={[tailwind.style('text-sm leading-5 font-inter-420-20'), { color: card.body }]}>
          <Text style={tailwind.style('font-inter-semibold-20')}>
            {i18n.t('CONVERSATION.REPLY_WINDOW.CLOSED_TITLE')}
          </Text>
          {` ${i18n.t('CONVERSATION.REPLY_WINDOW.CLOSED_BODY')}`}
        </Text>
        <Pressable
          onPress={onSendTemplate}
          accessibilityRole="button"
          style={{
            height: 48,
            borderRadius: 24,
            backgroundColor: tailwind.color('bg-brand'),
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text
            style={[tailwind.style('text-[15px] font-inter-semibold-20 text-brand-foreground')]}>
            {i18n.t('CONVERSATION.REPLY_WINDOW.SEND_TEMPLATE')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
