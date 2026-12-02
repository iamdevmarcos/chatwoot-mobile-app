import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type Props = {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

const VIEWBOX = 656;
const DOT_R = 64;
const DOTS = [
  { x: 170, y: 112 },
  { x: 70, y: 328 },
  { x: 170, y: 540 },
];

const STEP = 160;
const UP = 280;
const DOWN = 420;

export function LogoSpinner({ size = 32, color = '#231F20', style }: Props) {
  const s = size / VIEWBOX;
  const values = useRef(DOTS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = values.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * STEP),
          Animated.timing(v, {
            toValue: 1,
            duration: UP,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0,
            duration: DOWN,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay((DOTS.length - 1 - i) * STEP),
        ]),
      ),
    );

    const animation = Animated.parallel(loops);
    animation.start();
    return () => animation.stop();
  }, [values]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
      style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="184 184 656 656">
        <Path
          d="M493 188L520 188A324 324 0 0 1 838 450L718.5 450A208 208 0 0 0 520 304L493 304Z"
          fill={color}
          stroke={color}
          strokeWidth={10}
          strokeLinejoin="round"
        />
        <Path
          d="M493 836L520 836A324 324 0 0 0 838 574L718.5 574A208 208 0 0 1 520 720L493 720Z"
          fill={color}
          stroke={color}
          strokeWidth={10}
          strokeLinejoin="round"
        />
      </Svg>

      {DOTS.map((dot, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: (dot.x - DOT_R) * s,
            top: (dot.y - DOT_R) * s,
            width: DOT_R * 2 * s,
            height: DOT_R * 2 * s,
            borderRadius: DOT_R * s,
            backgroundColor: color,
            opacity: values[i].interpolate({
              inputRange: [0, 1],
              outputRange: [0.2, 1],
            }),
            transform: [
              {
                scale: values[i].interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.75, 1.1],
                }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}