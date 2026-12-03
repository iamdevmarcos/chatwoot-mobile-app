import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Platform, TextInput, TextInputProps, View } from 'react-native';
import Animated from 'react-native-reanimated';

type ProfileFieldProps = TextInputProps & {
  label: string;
  error?: string;
  isLast?: boolean;
};

const androidField = { includeFontPadding: false };

export const ProfileField = ({ label, error, isLast, style, ...inputProps }: ProfileFieldProps) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('px-4 pt-3', isLast ? 'pb-3' : 'pb-1')}>
      <Animated.Text style={tailwind.style('text-sm font-inter-420-20 text-gray-700')}>
        {label}
      </Animated.Text>
      <TextInput
        {...inputProps}
        underlineColorAndroid="transparent"
        placeholderTextColor={tailwind.color('text-gray-700')}
        style={[
          tailwind.style(
            'text-base font-inter-normal-20 text-gray-950 py-2 android:leading-[22px]',
          ),
          Platform.OS === 'android' ? androidField : null,
          style,
        ]}
      />
      {error ? (
        <Animated.Text style={tailwind.style('text-sm text-ruby-900 pb-1')}>{error}</Animated.Text>
      ) : null}
      {isLast ? null : <View style={tailwind.style('h-px bg-blackA-A3')} />}
    </View>
  );
};
