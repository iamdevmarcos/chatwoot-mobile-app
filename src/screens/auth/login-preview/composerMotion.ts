import { Easing, WithSpringConfig, WithTimingConfig } from 'react-native-reanimated';

export const COMPOSER_SPRING: WithSpringConfig = {
  damping: 24,
  stiffness: 320,
  mass: 0.72,
  overshootClamping: false,
};

export const COMPOSER_PRESS_SPRING: WithSpringConfig = {
  damping: 26,
  stiffness: 420,
  mass: 0.55,
};

export const COMPOSER_SWAP_SPRING: WithSpringConfig = {
  damping: 22,
  stiffness: 360,
  mass: 0.65,
};

export const CAMERA_SLOT_TIMING: WithTimingConfig = {
  duration: 150,
  easing: Easing.out(Easing.cubic),
};

export const MENU_MAX_HEIGHT = 272;

export const SCRIM_TIMING: WithTimingConfig = {
  duration: 260,
  easing: Easing.out(Easing.cubic),
};
