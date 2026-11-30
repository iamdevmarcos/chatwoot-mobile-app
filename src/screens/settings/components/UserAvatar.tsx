import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageSourcePropType,
  Pressable,
  Text,
  View,
  ViewProps,
} from 'react-native';
import { Image } from 'expo-image';
import { AvailabilityStatus } from '@/types/common/AvailabilityStatus';

import { cx, styleAdapter } from '@/utils';
import { userStatusList } from '@/constants';
import { CameraIcon } from '@/svg-icons';

function getInitials(name: string) {
  if (!name) {
    return;
  }
  const [firstName, lastName] = name.split(' ');

  const initials =
    firstName && lastName
      ? `${firstName.charAt(0)}${lastName.charAt(0)}`
      : `${firstName.charAt(0)}${firstName.charAt(1)}`;

  return initials.toUpperCase();
}

const getBgColorBasedOnStatus = (status: AvailabilityStatus) => {
  return userStatusList.find(value => value.status === status)?.statusColor || '';
};

const STATUS_INSET = 2;

const AvatarStatus = ({
  status,
  parentsBackground,
  side,
}: {
  status: AvailabilityStatus;
  parentsBackground: string;
  side: 'left' | 'right';
}) => {
  const tailwind = useTailwind();
  const bgColor = getBgColorBasedOnStatus(status);
  return (
    <View
      style={[
        tailwind.style('absolute border-[1.5px] border-white bg-white rounded-full bottom-[2px]'),
        side === 'left' ? { left: STATUS_INSET } : { right: STATUS_INSET },
        { borderColor: tailwind.color(parentsBackground) },
      ]}>
      <View style={tailwind.style(cx('rounded-full h-4 w-4', bgColor))} />
    </View>
  );
};

const AvatarImage = ({
  src,
  handleFallback,
}: {
  src: string | ImageSourcePropType;
  handleFallback: () => void;
}) => {
  const tailwind = useTailwind();
  const source = typeof src === 'string' ? { uri: src } : src;
  return (
    <Image
      source={source}
      style={tailwind.style('rounded-full h-24 w-24')}
      onError={handleFallback}
    />
  );
};

export interface UserAvatarProps extends ViewProps {
  /**
   * The image source (either a remote URL or a local file resource).
   * Check https://reactnative.dev/docs/image#imagesource
   */
  src?: string | ImageSourcePropType;
  /**
   * Name prop used for `alt` & calculate placeholder initials.
   */
  name: string;
  /**
   * Shows AvatarBadge with the given type
   *
   * @default none
   */
  status?: AvailabilityStatus;
  /**
   * StatusIndicator's Background Color & StatusIndicator Ring Color.
   *
   * @default "text-white"
   */
  parentsBackground: string;
  onPress?: () => void;
  isUpdating?: boolean;
}

export const UserAvatar: React.FC<Partial<UserAvatarProps>> = props => {
  const tailwind = useTailwind();
  const {
    name,
    src,
    status,
    parentsBackground = 'text-white',
    onPress,
    isUpdating = false,
    style,
    ...boxProps
  } = props;

  const isSourceAvailable = useMemo(() => (src ? true : false), [src]);
  const [imageAvailable, setImageAvailable] = useState(isSourceAvailable);
  const loadFallback = () => setImageAvailable(false);

  useEffect(() => {
    setImageAvailable(isSourceAvailable);
  }, [isSourceAvailable]);

  const content = (
    <>
      {imageAvailable && src ? (
        <AvatarImage src={src} handleFallback={loadFallback} />
      ) : name ? (
        <Text
          style={[
            tailwind.style('text-center uppercase text-gray-800 font-inter-medium-24 text-3xl'),
          ]}
          adjustsFontSizeToFit
          allowFontScaling={false}>
          {getInitials(name)}
        </Text>
      ) : null}
      {isUpdating ? (
        <View
          style={tailwind.style(
            'absolute inset-0 items-center justify-center rounded-full bg-black/35',
          )}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      ) : null}
      {onPress && !isUpdating ? (
        <View
          style={tailwind.style(
            'absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-white bg-gray-900',
          )}>
          <View style={tailwind.style('h-4 w-4')}>
            <CameraIcon stroke="#FFFFFF" />
          </View>
        </View>
      ) : null}
      {status ? (
        <AvatarStatus
          parentsBackground={parentsBackground}
          status={status}
          side={onPress ? 'left' : 'right'}
        />
      ) : null}
    </>
  );

  const containerStyle = [
    tailwind.style('relative items-center justify-center bg-gray-100 rounded-full h-24 w-24'),
    styleAdapter(style),
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        disabled={isUpdating}
        onPress={onPress}
        style={containerStyle}
        {...boxProps}>
        {content}
      </Pressable>
    );
  }

  return (
    <View style={containerStyle} {...boxProps}>
      {content}
    </View>
  );
};
