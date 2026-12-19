import { FONT, USE_PLATFORM_FONTS } from './fontPreset';

import Inter40020 from '@/assets/fonts/Inter-400-20.ttf';
import Inter42020 from '@/assets/fonts/Inter-420-20.ttf';
import Inter50024 from '@/assets/fonts/Inter-500-24.ttf';
import Inter58024 from '@/assets/fonts/Inter-580-24.ttf';
import Inter60020 from '@/assets/fonts/Inter-600-20.ttf';
import InstrumentSans400 from '@/assets/fonts/InstrumentSans-400.ttf';
import InstrumentSans500 from '@/assets/fonts/InstrumentSans-500.ttf';
import BricolageGrotesque600 from '@/assets/fonts/BricolageGrotesque-600.ttf';

const CURRENT_FONTS = {
  [FONT.regular]: Inter40020,
  [FONT.regularPlus]: Inter42020,
  [FONT.medium]: Inter50024,
  [FONT.titleSoft]: Inter58024,
  [FONT.title]: Inter60020,
};

// Same names as the current fonts. Screens keep calling Inter-400-20 and so on.
const PLATFORM_FONTS = {
  [FONT.regular]: InstrumentSans400,
  [FONT.regularPlus]: InstrumentSans400,
  [FONT.medium]: InstrumentSans500,
  [FONT.titleSoft]: BricolageGrotesque600,
  [FONT.title]: BricolageGrotesque600,
};

export const APP_FONTS = USE_PLATFORM_FONTS ? PLATFORM_FONTS : CURRENT_FONTS;
