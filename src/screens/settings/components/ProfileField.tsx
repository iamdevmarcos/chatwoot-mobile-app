import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Platform, TextInput, TextInputProps, View } from 'react-native';
import Animated from 'react-native-reanimated';

type ProfileFieldProps = TextInputProps & {
  label: string;
  error?: string;
  isLast?: boolean;
  trailing?: React.ReactNode;
};

const androidField = { includeFontPadding: false };

export const ProfileField = ({
  label,
  error,
  isLast,
  style,
  trailing,
  ...inputProps
}: ProfileFieldProps) => {
  const tailwind = useTailwind();
  const ink = tailwind.isDark ? '#F4F4F4' : '#0C0C0C';
  const placeholder = tailwind.isDark ? '#C8C8C8' : '#3A3A3A';
  return (
    <View style={tailwind.style('px-4 pt-3', isLast ? 'pb-3' : 'pb-1')}>
      <Animated.Text style={[tailwind.style('text-sm font-inter-420-20'), { color: ink }]}>
        {label}
      </Animated.Text>
      <View style={tailwind.style('flex-row items-center')}>
        <TextInput
          {...inputProps}
          underlineColorAndroid="transparent"
          placeholderTextColor={placeholder}
          style={[
            tailwind.style('flex-1 text-base font-inter-normal-20 py-2 android:leading-[22px]'),
            { color: ink },
            Platform.OS === 'android' ? androidField : null,
            style,
          ]}
        />
        {trailing}
      </View>
      {error ? (
        <Animated.Text style={tailwind.style('text-sm text-ruby-900 pb-1')}>{error}</Animated.Text>
      ) : null}
      {isLast ? null : <View style={tailwind.style('h-px bg-blackA-A3')} />}
    </View>
  );
};
