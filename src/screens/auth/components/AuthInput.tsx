import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type TextInputFocusEventData,
  type TextInputProps,
} from 'react-native';

import { Icon } from '@/components-next';
import { COLOR_BRAND } from '@/theme/brandColors';
import { tailwind } from '@/theme';

const FIELD_HEIGHT = 54;
const FIELD_RADIUS = 14;
const ICON_COLOR = '#5C5C5C';

interface AuthInputProps extends TextInputProps {
  leftIcon: React.ReactNode;
  rightAccessory?: React.ReactNode;
  hasError?: boolean;
  errorMessage?: string;
}

export const AuthInput = forwardRef<TextInput, AuthInputProps>(function AuthInput(
  {
    leftIcon,
    rightAccessory,
    hasError = false,
    errorMessage,
    onFocus,
    onBlur,
    style,
    ...textInputProps
  },
  ref,
) {
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setIsFocused(true);
    onFocus?.(event);
  };

  const handleBlur = (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setIsFocused(false);
    onBlur?.(event);
  };

  const borderWidth = hasError || isFocused ? 1.5 : 0;
  const borderColor = hasError ? '#C9251B' : isFocused ? COLOR_BRAND : 'transparent';
  const backgroundColor = hasError || isFocused ? '#FFFFFF' : '#F3F3F3';

  return (
    <View style={tailwind.style('gap-1.5')}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: FIELD_HEIGHT,
          borderRadius: FIELD_RADIUS,
          backgroundColor,
          borderWidth,
          borderColor,
          paddingLeft: 14,
          paddingRight: rightAccessory ? 4 : 14,
        }}>
        <View
          accessible={false}
          style={{ width: 20, height: 20, marginRight: 10 }}
          accessibilityElementsHidden>
          {leftIcon}
        </View>
        <TextInput
          ref={ref}
          style={[
            tailwind.style('flex-1 font-inter-normal-20 text-[#0C0C0C]'),
            { fontSize: 16, paddingVertical: 0, minHeight: FIELD_HEIGHT - borderWidth * 2 },
            style,
          ]}
          placeholderTextColor="#767676"
          {...textInputProps}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        {rightAccessory}
      </View>
      {hasError && errorMessage ? (
        <View style={tailwind.style('flex-row items-center gap-1.5')}>
          <View
            accessibilityElementsHidden
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: '#C9251B',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>!</Text>
          </View>
          <Text style={{ color: '#C9251B', fontSize: 13, lineHeight: 18 }}>{errorMessage}</Text>
        </View>
      ) : null}
    </View>
  );
});

interface PasswordToggleProps {
  showPassword: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  hiddenIcon: React.ReactNode;
}

export function PasswordToggle({ showPassword, onToggle, icon, hiddenIcon }: PasswordToggleProps) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
      hitSlop={8}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon size={20} icon={showPassword ? icon : hiddenIcon} />
    </Pressable>
  );
}

export const AUTH_INPUT_ICON_COLOR = ICON_COLOR;
