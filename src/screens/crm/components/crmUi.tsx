import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { LogoSpinner } from '@/components-next';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { COLOR_BRAND } from '@/theme/brandColors';

import { chartPolyline } from '../crmModel';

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
          <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: COLOR_BRAND }]}>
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
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  dot?: string;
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
          backgroundColor: selected ? palette.ink : palette.field,
          borderColor: palette.line,
          borderWidth: selected ? 0 : 1,
        },
      ]}>
      {dot ? (
        <View style={[tailwind.style('w-2 h-2 rounded-full mr-2'), { backgroundColor: dot }]} />
      ) : null}
      <Text
        style={[
          tailwind.style('text-sm font-inter-medium-24'),
          { color: selected ? palette.canvas : palette.ink },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
};

export const CrmField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  testID,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'decimal-pad';
  multiline?: boolean;
  testID?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('mb-3')}>
      <Text
        style={[tailwind.style('text-xs font-inter-medium-24 mb-1.5'), { color: palette.muted }]}>
        {label}
      </Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.subtle}
        keyboardType={keyboardType}
        multiline={multiline}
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

export const StageChart = ({ values }: { values: number[] }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [width, setWidth] = useState(0);
  const height = 148;
  const points = chartPolyline(values, width, height);
  const total = values.reduce((sum, value) => sum + value, 0);

  return (
    <View
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[
        tailwind.style('rounded-3xl p-4 mt-3'),
        { backgroundColor: palette.field, borderColor: palette.hairline, borderWidth: 1 },
      ]}>
      <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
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
        <Svg width={Math.max(width - 32, 0)} height={height} style={tailwind.style('mt-3')}>
          <Polyline
            points={points}
            fill="none"
            stroke={COLOR_BRAND}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
};
