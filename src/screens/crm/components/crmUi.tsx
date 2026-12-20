import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { Easing } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';

import { LogoSpinner, Skeleton, SkeletonGroup } from '@/components-next';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { BadgeCheckIcon } from '@/svg-icons/common/BadgeCheck';
import { useScaleAnimation } from '@/utils';

import { chartArea, chartDayLabel, chartPoints, nearestPointIndex } from '../crmModel';
import { CheckIcon, LockIcon } from './crmIcons';

export const CRM_TONES = {
  neon: '#70F250',
  neonInk: '#0C0C0C',
  neonTint: 'rgba(112, 242, 80, 0.16)',
  violet: '#6D37FF',
  violetTint: 'rgba(109, 55, 255, 0.14)',
  warning: '#B35400',
  warningTint: 'rgba(179, 84, 0, 0.14)',
  error: '#C9251B',
  errorTint: 'rgba(201, 37, 27, 0.14)',
  success: '#1F7A30',
  successTint: 'rgba(31, 122, 48, 0.14)',
  info: '#1668B8',
  infoTint: 'rgba(22, 104, 184, 0.14)',
};

const PRESS_SCALE = 0.97;
const PRESS_MS = 120;
const CHART_HEIGHT = 148;
const CARD_SKELETON_COUNT = 4;
const TILE_SKELETON_COUNT = 4;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const ScalePressable = ({
  style,
  children,
  ...props
}: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) => {
  const { handlers, animatedStyle } = useScaleAnimation({
    type: 'timing',
    value: PRESS_SCALE,
    config: { duration: PRESS_MS, easing: Easing.out(Easing.cubic) },
  });
  return (
    <AnimatedPressable
      {...props}
      onPressIn={event => {
        handlers.onPressIn();
        props.onPressIn?.(event);
      }}
      onPressOut={event => {
        handlers.onPressOut();
        props.onPressOut?.(event);
      }}
      style={[style, props.disabled ? null : animatedStyle]}>
      {children}
    </AnimatedPressable>
  );
};

export const SectionTitle = ({ title, right }: { title: string; right?: ReactNode }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('flex-row items-center justify-between px-4 mt-6 mb-2')}>
      <Text
        style={[
          tailwind.style('text-xs font-inter-semibold-20 tracking-wide uppercase'),
          { color: palette.subtle },
        ]}>
        {title}
      </Text>
      {right}
    </View>
  );
};

export const SheetTitle = ({ title, body }: { title: string; body?: string }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('px-5 pb-3')}>
      <Text style={[tailwind.style('text-lg font-inter-semibold-20'), { color: palette.ink }]}>
        {title}
      </Text>
      {body ? (
        <Text
          style={[tailwind.style('text-sm font-inter-normal-20 mt-1'), { color: palette.muted }]}>
          {body}
        </Text>
      ) : null}
    </View>
  );
};

export const SheetRow = ({
  label,
  hint,
  dot,
  selected,
  locked,
  destructive,
  icon,
  onPress,
  testID,
}: {
  label: string;
  hint?: string;
  dot?: string;
  selected?: boolean;
  locked?: boolean;
  destructive?: boolean;
  icon?: ReactNode;
  onPress: () => void;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const ink = destructive ? CRM_TONES.error : palette.ink;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: locked, selected }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => [
        tailwind.style('flex-row items-center px-5 min-h-[52px]'),
        { backgroundColor: pressed ? palette.mist : 'transparent', opacity: locked ? 0.5 : 1 },
      ]}>
      {icon ? <View style={tailwind.style('w-6 mr-3 items-center')}>{icon}</View> : null}
      {dot ? (
        <View style={[tailwind.style('w-2.5 h-2.5 rounded-full mr-3'), { backgroundColor: dot }]} />
      ) : null}
      <Text
        numberOfLines={1}
        style={[tailwind.style('flex-1 text-base font-inter-normal-20'), { color: ink }]}>
        {label}
      </Text>
      {hint ? (
        <Text
          style={[tailwind.style('text-xs font-inter-medium-24 ml-2'), { color: palette.subtle }]}>
          {hint}
        </Text>
      ) : null}
      {locked ? (
        <View style={tailwind.style('ml-2')}>
          <LockIcon color={palette.subtle} size={16} />
        </View>
      ) : null}
      {selected ? (
        <View style={tailwind.style('ml-2')}>
          <CheckIcon color={palette.check} size={18} />
        </View>
      ) : null}
    </Pressable>
  );
};

export const Badge = ({
  label,
  color,
  background,
  icon,
}: {
  label: string;
  color: string;
  background: string;
  icon?: ReactNode;
}) => {
  const tailwind = useTailwind();
  return (
    <View
      style={[
        tailwind.style('flex-row items-center rounded-md px-1.5 h-[22px] mr-1.5 mb-1.5'),
        { backgroundColor: background },
      ]}>
      {icon ? <View style={tailwind.style('mr-1')}>{icon}</View> : null}
      <Text numberOfLines={1} style={[tailwind.style('text-xs font-inter-medium-24'), { color }]}>
        {label}
      </Text>
    </View>
  );
};

export const OpportunityListSkeleton = () => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <SkeletonGroup>
      {Array.from({ length: CARD_SKELETON_COUNT }, (_, index) => (
        <View
          key={index}
          style={[
            tailwind.style('mx-4 mb-3 rounded-[20px] px-3.5 pt-3.5 pb-2.5'),
            { borderColor: palette.hairline, borderWidth: 1 },
          ]}>
          <View style={tailwind.style('flex-row items-center')}>
            <Skeleton width={40} height={40} radius={20} />
            <View style={tailwind.style('flex-1 ml-3')}>
              <Skeleton width="58%" height={14} radius={7} />
              <Skeleton width="36%" height={12} radius={6} style={tailwind.style('mt-2')} />
            </View>
          </View>
          <View style={tailwind.style('flex-row mt-3')}>
            <Skeleton width={108} height={26} radius={13} />
            <Skeleton width={84} height={26} radius={13} style={tailwind.style('ml-1.5')} />
          </View>
          <View
            style={[
              tailwind.style('flex-row items-center justify-between mt-3 pt-2'),
              { borderTopWidth: 1, borderTopColor: palette.hairline },
            ]}>
            <Skeleton width={120} height={14} radius={7} />
            <Skeleton width={72} height={36} radius={18} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
};

export const DashboardSkeleton = () => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <SkeletonGroup>
      <View
        style={[
          tailwind.style('mx-4 mt-2 rounded-3xl p-4'),
          { borderColor: palette.hairline, borderWidth: 1 },
        ]}>
        <Skeleton width="45%" height={16} radius={8} />
        <View style={tailwind.style('flex-row flex-wrap mt-4')}>
          {Array.from({ length: TILE_SKELETON_COUNT }, (_, index) => (
            <View key={index} style={[{ width: '50%' }, tailwind.style('pr-2 mb-2')]}>
              <Skeleton width="100%" height={56} radius={14} />
            </View>
          ))}
        </View>
      </View>
      <Skeleton
        width="auto"
        height={CHART_HEIGHT}
        radius={20}
        style={tailwind.style('mx-4 mt-4')}
      />
    </SkeletonGroup>
  );
};

export const CrmSpinner = () => {
  const palette = useChatsPalette();
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-1 items-center justify-center')}>
      <LogoSpinner color={palette.ink} />
    </View>
  );
};

export const CrmMessage = ({
  title,
  body,
  action,
  onAction,
}: {
  title: string;
  body?: string;
  action?: string;
  onAction?: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('px-6 py-10 items-center')}>
      <Text
        style={[
          tailwind.style('text-base font-inter-medium-24 text-center'),
          { color: palette.ink },
        ]}>
        {title}
      </Text>
      {body ? (
        <Text
          style={[
            tailwind.style('text-sm font-inter-normal-20 text-center mt-2'),
            { color: palette.muted },
          ]}>
          {body}
        </Text>
      ) : null}
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={tailwind.style('mt-4 px-4 py-2')}>
          <Text
            style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.check }]}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export const FilterChip = ({
  label,
  selected,
  onPress,
  dot,
  official,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  dot?: string;
  official?: boolean;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        tailwind.style('flex-row items-center h-9 px-3 rounded-full mr-2'),
        {
          backgroundColor: selected ? CRM_TONES.neon : palette.field,
        },
      ]}>
      {dot ? (
        <View style={[tailwind.style('w-2 h-2 rounded-full mr-2'), { backgroundColor: dot }]} />
      ) : null}
      <Text
        style={[
          tailwind.style('text-sm font-inter-medium-24'),
          { color: selected ? CRM_TONES.neonInk : palette.ink },
        ]}>
        {label}
      </Text>
      {official ? (
        <View style={tailwind.style('ml-1')}>
          <BadgeCheckIcon size={14} color={selected ? CRM_TONES.neonInk : palette.muted} />
        </View>
      ) : null}
    </Pressable>
  );
};

type CrmButtonTone = 'primary' | 'secondary' | 'destructive';

export const CrmButton = ({
  label,
  onPress,
  tone = 'primary',
  busy,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  tone?: CrmButtonTone;
  busy?: boolean;
  disabled?: boolean;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const fill = {
    primary: CRM_TONES.neon,
    secondary: palette.field,
    destructive: CRM_TONES.error,
  }[tone];
  const ink = {
    primary: CRM_TONES.neonInk,
    secondary: palette.ink,
    destructive: '#FFFFFF',
  }[tone];
  const blocked = disabled || busy;
  return (
    <ScalePressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked}
      onPress={onPress}
      style={[
        tailwind.style('h-[52px] rounded-full items-center justify-center px-6'),
        { backgroundColor: fill, opacity: disabled ? 0.45 : 1 },
      ]}>
      {busy ? (
        <ActivityIndicator color={ink} />
      ) : (
        <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: ink }]}>
          {label}
        </Text>
      )}
    </ScalePressable>
  );
};

export const CrmField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  autoFocus,
  testID,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'decimal-pad' | 'number-pad';
  multiline?: boolean;
  autoFocus?: boolean;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('mb-3')}>
      {label ? (
        <Text
          style={[tailwind.style('text-xs font-inter-medium-24 mb-1.5'), { color: palette.muted }]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.subtle}
        keyboardType={keyboardType}
        multiline={multiline}
        autoFocus={autoFocus}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        style={[
          tailwind.style('rounded-2xl px-3 py-3 text-base font-inter-normal-20'),
          {
            color: palette.ink,
            backgroundColor: palette.field,
            minHeight: multiline ? 88 : 48,
            textAlignVertical: multiline ? 'top' : 'center',
          },
        ]}
      />
    </View>
  );
};

const CHART_DOT_LIMIT = 31;
const TOOLTIP_WIDTH = 168;

export const StageChart = ({
  values,
  counts,
  dates,
  total,
}: {
  values: number[];
  counts: number[];
  dates: string[];
  total: number;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(-1);
  const height = CHART_HEIGHT;
  const chartWidth = Math.max(width - 32, 0);
  const coords = chartPoints(values, chartWidth, height);
  const points = coords.map(point => `${point.x},${point.y}`).join(' ');
  const area = chartArea(points, height);
  const showDots = coords.length <= CHART_DOT_LIMIT;
  const selected = active >= 0 && active < coords.length ? active : -1;
  const locale = i18n.locale.replace('_', '-');

  useEffect(() => {
    setActive(-1);
  }, [values.length, total]);

  const pick = (x: number) => {
    const index = nearestPointIndex(coords, x);
    setActive(current => (current === index ? -1 : index));
  };

  const tooltip =
    selected >= 0 ? (
      <View
        pointerEvents="none"
        testID="crm-chart-tooltip"
        style={[
          tailwind.style('absolute rounded-xl px-3 py-2'),
          {
            width: TOOLTIP_WIDTH,
            backgroundColor: palette.ink,
            left: Math.min(
              Math.max(coords[selected].x - TOOLTIP_WIDTH / 2, 0),
              Math.max(chartWidth - TOOLTIP_WIDTH, 0),
            ),
            ...(coords[selected].y > height / 2
              ? { top: Math.max(coords[selected].y - 76, 0) }
              : { top: coords[selected].y + 12 }),
          },
        ]}>
        <Text style={[tailwind.style('text-xs font-inter-semibold-20'), { color: palette.canvas }]}>
          {chartDayLabel(dates[selected] ?? '', locale)}
        </Text>
        <Text
          style={[
            tailwind.style('text-xs font-inter-normal-20 mt-0.5'),
            { color: palette.canvas },
          ]}>
          {i18n.t('CRM.CHART_TOTAL', { count: values[selected] ?? 0 })}
        </Text>
        <Text style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.canvas }]}>
          {i18n.t('CRM.CHART_DAY', { count: counts[selected] ?? 0 })}
        </Text>
      </View>
    ) : null;

  return (
    <View
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[
        tailwind.style('rounded-3xl p-4'),
        { backgroundColor: palette.canvas, borderColor: palette.hairline, borderWidth: 1 },
      ]}>
      <Text style={[tailwind.style('text-[28px] font-inter-semibold-20'), { color: palette.ink }]}>
        {total}
      </Text>
      <Text style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
        {i18n.t('CRM.NEW_COUNT', { count: total })}
      </Text>
      {total === 0 ? (
        <Text
          style={[
            tailwind.style('text-sm font-inter-normal-20 mt-6 mb-4'),
            { color: palette.muted },
          ]}>
          {i18n.t('CRM.CHART_EMPTY')}
        </Text>
      ) : points ? (
        <Pressable
          testID="crm-chart"
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CRM.NEW')}
          onPress={event => pick(event.nativeEvent.locationX)}
          style={[tailwind.style('mt-3'), { width: chartWidth, height }]}>
          <Svg width={chartWidth} height={height}>
            <Defs>
              <LinearGradient id="crmArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={CRM_TONES.neon} stopOpacity={0.35} />
                <Stop offset="1" stopColor={CRM_TONES.neon} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {area ? <Path d={area} fill="url(#crmArea)" /> : null}
            <Polyline
              points={points}
              fill="none"
              stroke={palette.check}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {showDots
              ? coords.map((point, index) => (
                  <Circle
                    key={index}
                    cx={point.x}
                    cy={point.y}
                    r={3}
                    fill={palette.check}
                    stroke={palette.canvas}
                    strokeWidth={1}
                  />
                ))
              : null}
            {selected >= 0 ? (
              <Circle
                cx={coords[selected].x}
                cy={coords[selected].y}
                r={6}
                fill={palette.check}
                stroke={palette.canvas}
                strokeWidth={2}
              />
            ) : null}
          </Svg>
          {tooltip}
        </Pressable>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
};
