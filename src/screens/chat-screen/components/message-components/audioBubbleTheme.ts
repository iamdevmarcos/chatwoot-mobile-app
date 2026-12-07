import { MESSAGE_VARIANTS } from '@/constants';

const INK = '#1C1C1E';

const LIGHT_BUBBLE_WHEN_DARK = new Set<string>([MESSAGE_VARIANTS.UNSUPPORTED]);

export type AudioControlTheme = {
  iconColor: string;
  buttonClass: string;
  trackColor: string;
  filledTrackColor: string;
  knobStyle: string;
  failureColor: string;
  waveIdle: string;
  wavePlayed: string;
  timeClass: string;
};

export const audioControlsAreLight = (variant: string, isDark: boolean) => {
  if (variant === MESSAGE_VARIANTS.ERROR) {
    return true;
  }
  if (!isDark) {
    return false;
  }
  return !LIGHT_BUBBLE_WHEN_DARK.has(variant);
};

export const audioControlTheme = (variant: string, isDark: boolean): AudioControlTheme => {
  if (audioControlsAreLight(variant, isDark)) {
    return {
      iconColor: INK,
      buttonClass: 'bg-whiteA-A11',
      trackColor: 'bg-whiteA-A8',
      filledTrackColor: 'bg-whiteA-A12',
      knobStyle: 'border-white',
      failureColor: 'text-white',
      waveIdle: 'rgba(255,255,255,0.45)',
      wavePlayed: '#FFFFFF',
      timeClass: 'text-white',
    };
  }

  return {
    iconColor: INK,
    buttonClass: 'bg-blackA-A7',
    trackColor: 'bg-gray-800',
    filledTrackColor: 'bg-blue-700',
    knobStyle: 'border-blue-800',
    failureColor: 'text-gray-900',
    waveIdle: '#C8C8CC',
    wavePlayed: INK,
    timeClass: 'text-gray-950',
  };
};
