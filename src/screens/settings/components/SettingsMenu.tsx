import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from '@/components-next/common/icon';
import { CaretRight } from '@/svg-icons';

const BRAND_GREEN = '#70F250';
const SWITCH_OFF = '#C9D7E3';

export type SettingsMenuRow = {
  key: string;
  title: string;
  icon?: React.ReactNode;
  value?: string;
  onPress?: () => void;
  checked?: boolean;
  onToggle?: (next: boolean) => void;
  disabled?: boolean;
};

type SettingsSectionProps = {
  title?: string;
  rows: SettingsMenuRow[];
  emptyLabel?: string;
};

const MenuRow = ({ row, isLast }: { row: SettingsMenuRow; isLast: boolean }) => {
  const tailwind = useTailwind();
  const isSwitch = row.onToggle !== undefined;
  const rowBody = (
    <Animated.View style={tailwind.style('flex-row items-center pl-3 min-h-[48px]')}>
      {row.icon ? (
        <Animated.View style={tailwind.style('w-7 h-7 items-center justify-center')}>
          <Icon icon={row.icon} size={22} />
        </Animated.View>
      ) : null}
      <Animated.View
        style={tailwind.style(
          'flex-1 flex-row items-center justify-between py-[11px] pr-3 gap-3',
          row.icon ? 'ml-2' : '',
          !isLast ? 'border-b-[1px] border-b-blackA-A3' : '',
        )}>
        <Animated.Text
          style={tailwind.style(
            'flex-1 text-base font-inter-420-20 leading-[22px] tracking-[0.16px] text-gray-950',
          )}>
          {row.title}
        </Animated.Text>
        {row.value ? (
          <Animated.Text
            numberOfLines={1}
            style={tailwind.style(
              'text-base font-inter-normal-20 leading-[22px] text-gray-900 max-w-[140px]',
            )}>
            {row.value}
          </Animated.Text>
        ) : null}
        {isSwitch ? (
          <Switch
            trackColor={{ false: SWITCH_OFF, true: BRAND_GREEN }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={SWITCH_OFF}
            style={styles.switch}
            disabled={row.disabled}
            value={Boolean(row.checked)}
            onValueChange={row.onToggle}
          />
        ) : (
          <Icon icon={<CaretRight />} size={20} />
        )}
      </Animated.View>
    </Animated.View>
  );

  if (isSwitch) {
    return (
      <View
        accessibilityRole="switch"
        accessibilityState={{ checked: row.checked, disabled: row.disabled }}>
        {rowBody}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={row.disabled}
      onPress={row.onPress}
      style={({ pressed }) => tailwind.style(pressed ? 'bg-gray-100' : '')}>
      {rowBody}
    </Pressable>
  );
};

export const SettingsSection = ({ title, rows, emptyLabel }: SettingsSectionProps) => {
  const tailwind = useTailwind();
  const showEmpty = rows.length === 0 && Boolean(emptyLabel);
  return (
    <Animated.View style={tailwind.style('pt-6')}>
      {title ? (
        <Animated.View style={tailwind.style('pl-4 pb-3')}>
          <Animated.Text
            style={tailwind.style(
              'text-sm font-inter-medium-24 leading-[16px] tracking-[0.32px] text-gray-700',
            )}>
            {title}
          </Animated.Text>
        </Animated.View>
      ) : null}
      {showEmpty ? (
        <Animated.Text style={tailwind.style('px-5 text-sm text-gray-700')}>
          {emptyLabel}
        </Animated.Text>
      ) : (
        <Animated.View style={tailwind.style('rounded-[13px] mx-4 overflow-hidden bg-white')}>
          {rows.map((row, index) => (
            <MenuRow key={row.key} row={row} isLast={index === rows.length - 1} />
          ))}
        </Animated.View>
      )}
    </Animated.View>
  );
};

export const SettingsSignOut = ({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) =>
        tailwind.style(
          'mx-4 mt-6 rounded-[13px] bg-white py-[14px] items-center',
          pressed ? 'bg-gray-100' : '',
          disabled ? 'opacity-50' : '',
        )
      }>
      <Animated.Text style={tailwind.style('text-base font-inter-medium-24 text-ruby-800')}>
        {label}
      </Animated.Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  switch: {
    transform: [{ scale: 0.85 }],
  },
});
