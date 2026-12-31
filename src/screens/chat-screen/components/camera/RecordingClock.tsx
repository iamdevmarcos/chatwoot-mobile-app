import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatVoiceClock } from '../message-components/voiceWaveformModel';

const TICK_MS = 250;

export const RecordingClock = () => {
  const tailwind = useTailwind();
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <View
      testID="camera-recording-clock"
      accessible
      accessibilityLabel={i18n.t('CAMERA_CAPTURE.RECORDING')}
      style={styles.clock}>
      <Text style={[tailwind.style('text-base font-inter-medium-24'), styles.time]}>
        {formatVoiceClock(now - startedAt)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  clock: {
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: '#C9251B',
  },
  time: { color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
