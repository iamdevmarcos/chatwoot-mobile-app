import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

import { LOGIN_GREEN, MARK_SIZE, RING_CIRCUMFERENCE, RING_RADIUS } from './loginMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedGroup = Animated.createAnimatedComponent(G);

interface LoginMarkProps {
  dash: SharedValue<number>;
  arcRotation: SharedValue<number>;
  dotsOpacity: SharedValue<number>;
}

export function LoginMark({ dash, arcRotation, dotsOpacity }: LoginMarkProps) {
  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE - dash.value,
  }));

  const arcTurnProps = useAnimatedProps(() => ({
    rotation: arcRotation.value,
  }));

  const dotsProps = useAnimatedProps(() => ({
    opacity: dotsOpacity.value,
  }));

  return (
    <Svg width={MARK_SIZE} height={MARK_SIZE} viewBox="0 0 100 100" style={styles.mark}>
      <AnimatedGroup originX={50} originY={50} animatedProps={arcTurnProps}>
        <AnimatedCircle
          cx={50}
          cy={50}
          r={RING_RADIUS}
          stroke={LOGIN_GREEN}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
          animatedProps={arcProps}
        />
      </AnimatedGroup>
      <AnimatedGroup animatedProps={dotsProps}>
        <Circle cx={23} cy={23} r={6.5} fill={LOGIN_GREEN} />
        <Circle cx={14} cy={50} r={6.5} fill={LOGIN_GREEN} opacity={0.6} />
        <Circle cx={23} cy={77} r={6.5} fill={LOGIN_GREEN} opacity={0.35} />
      </AnimatedGroup>
    </Svg>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: MARK_SIZE,
    height: MARK_SIZE,
  },
});
