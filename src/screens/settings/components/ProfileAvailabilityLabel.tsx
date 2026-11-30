import { useTailwind } from '@/theme/useTailwind';
import { Text, View } from 'react-native';

import { userStatusList } from '@/constants';
import { AvailabilityStatus } from '@/types';
import i18n from 'i18n';

const STATUS_DOT_SIZE = 13;
const STATUS_RING_WIDTH = 2;

type ProfileAvailabilityLabelProps = {
  status: AvailabilityStatus;
  surfaceBackground: string;
};

export function ProfileAvailabilityLabel({
  status,
  surfaceBackground,
}: ProfileAvailabilityLabelProps) {
  const tailwind = useTailwind();
  const label = i18n.t(`AVAILABILITY.${status.toUpperCase()}`);
  const dotColor =
    userStatusList.find(value => value.status === status)?.statusColor || 'bg-gray-800';
  const ringColor = tailwind.color(surfaceBackground) ?? '#FFFFFF';

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={label}
      style={tailwind.style('flex-row items-center gap-1.5')}>
      <View
        style={[
          tailwind.style('rounded-full items-center justify-center'),
          {
            width: STATUS_DOT_SIZE + STATUS_RING_WIDTH * 2,
            height: STATUS_DOT_SIZE + STATUS_RING_WIDTH * 2,
            backgroundColor: ringColor,
          },
        ]}>
        <View
          style={tailwind.style('rounded-full', dotColor, {
            width: STATUS_DOT_SIZE,
            height: STATUS_DOT_SIZE,
          })}
        />
      </View>
      <Text style={tailwind.style('text-[15px] font-inter-420-20 leading-[17.25px] text-gray-700')}>
        {label}
      </Text>
    </View>
  );
}
