import React, { useCallback } from 'react';
import { Pressable, Text } from 'react-native';
import Animated from 'react-native-reanimated';

import { useScaleAnimation } from '@/utils';

import { COLOR_ON_BRAND } from '@/theme/brandColors';

import { LOGIN_GREEN } from '../login-transition/loginMotion';
import { LoadingSymbol } from './LoadingSymbol';

interface LoginPrimaryButtonProps {
  label: string;
  disabled: boolean;
  isLoading: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  testID?: string;
}

export function LoginPrimaryButton({
  label,
  disabled,
  isLoading,
  reduceMotion,
  onPress,
  testID = 'login-submit',
}: LoginPrimaryButtonProps) {
  const { handlers, animatedStyle } = useScaleAnimation({
    type: 'timing',
    value: 0.97,
    config: { duration: 120 },
  });

  const handlePress = useCallback(() => {
    if (!disabled && !isLoading) {
      onPress();
    }
  }, [disabled, isLoading, onPress]);

  const backgroundColor = disabled ? '#EDEDED' : LOGIN_GREEN;
  const textColor = disabled ? '#9A9A9A' : COLOR_ON_BRAND;

  return (
    <Animated.View style={[animatedStyle, { width: '100%' }]}>
      <Pressable
        onPress={handlePress}
        disabled={disabled || isLoading}
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || isLoading, busy: isLoading }}
        accessibilityLabel={label}
        style={{
          height: 56,
          borderRadius: 28,
          backgroundColor,
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
        }}
        {...handlers}>
        {isLoading ? (
          <LoadingSymbol reduceMotion={reduceMotion} />
        ) : (
          <Text
            style={{
              color: textColor,
              fontSize: 16,
              lineHeight: 20,
              fontFamily: 'Inter-600-20',
            }}>
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}
