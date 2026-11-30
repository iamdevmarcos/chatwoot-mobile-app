import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';

import i18n from 'i18n';

import { AppearancePicker } from './components/AppearancePicker';
import { SettingsSubpage } from './components/SettingsSubpage';

const AppearanceScreen = () => {
  const tailwind = useTailwind();
  return (
    <SettingsSubpage title={i18n.t('SETTINGS.THEME')}>
      <Animated.View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>
        <AppearancePicker />
      </Animated.View>
    </SettingsSubpage>
  );
};

export default AppearanceScreen;
