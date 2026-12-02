import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useMemo, useState } from 'react';
import { ImageSourcePropType, Pressable, Text, View, ViewProps } from 'react-native';
import { Image } from 'expo-image';

import { LogoSpinner } from '@/components-next';
import { userStatusList } from '@/constants';
import { AvailabilityStatus } from '@/types';
import { styleAdapter } from '@/utils';
import { CameraIcon } from '@/svg-icons';
import i18n from 'i18n';

const DEFAULT_AVATAR_SIZE = 144;
const CAMERA_BADGE_RATIO = 30 / DEFAULT_AVATAR_SIZE;
const CAMERA_ICON_RATIO = 16 / 30;
const CAMERA_RING_WIDTH = 2.5;
const BADGE_CENTER_RATIO = 0.146;
const STATUS_DOT_SIZE = 13;
const STATUS_RING_WIDTH = 2;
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

const AvatarImage = ({
  src,
  size,
  handleFallback,
}: {
  src: string | ImageSourcePropType;
  size: number;
  handleFallback: () => void;
}) => {
  const tailwind = useTailwind();
  const source = typeof src === 'string' ? { uri: src } : src;
  return (
    <Image
      source={source}
      style={tailwind.style('rounded-full', { width: size, height: size })}
      onError={handleFallback}
    />
  );
};

export interface UserAvatarProps extends ViewProps {
  src?: string | ImageSourcePropType;
  name: string;
  parentsBackground: string;
  onPress?: () => void;
  isUpdating?: boolean;
  size?: number;
  status?: AvailabilityStatus;
}

export const UserAvatar: React.FC<Partial<UserAvatarProps>> = props => {
  const tailwind = useTailwind();
  const {
    name,
    src,
    parentsBackground = 'text-white',
    onPress,
    isUpdating = false,
    size = DEFAULT_AVATAR_SIZE,
    status,
    style,
    ...boxProps
  } = props;

  const ringColor = tailwind.color(parentsBackground) ?? '#FFFFFF';
  const cameraBadgeSize = size * CAMERA_BADGE_RATIO;
  const cameraIconSize = cameraBadgeSize * CAMERA_ICON_RATIO;
  const cameraBadgeEdge = (size / 2) * BADGE_CENTER_RATIO - cameraBadgeSize / 2;
  const statusColor =
    userStatusList.find(value => value.status === status)?.statusColor || 'bg-gray-800';
  const isSourceAvailable = useMemo(() => (src ? true : false), [src]);
  const [imageAvailable, setImageAvailable] = useState(isSourceAvailable);
  const loadFallback = () => setImageAvailable(false);

  useEffect(() => {
    setImageAvailable(isSourceAvailable);
  }, [isSourceAvailable]);

  const content = (
    <>
      {imageAvailable && src ? (
        <AvatarImage src={src} size={size} handleFallback={loadFallback} />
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
          <LogoSpinner size={28} color="#FFFFFF" />
        </View>
      ) : null}
      {onPress && !isUpdating ? (
        <View
          pointerEvents="none"
          style={[
            tailwind.style('absolute items-center justify-center rounded-full bg-gray-900'),
            {
              width: cameraBadgeSize,
              height: cameraBadgeSize,
              right: cameraBadgeEdge,
              bottom: cameraBadgeEdge,
              borderWidth: CAMERA_RING_WIDTH,
              borderColor: ringColor,
            },
          ]}>
          <View style={{ width: cameraIconSize, height: cameraIconSize }}>
            <CameraIcon stroke="#FFFFFF" />
          </View>
        </View>
      ) : null}
      {status && !onPress ? (
        <View
          style={[
            tailwind.style('absolute rounded-full items-center justify-center'),
            {
              width: STATUS_DOT_SIZE + STATUS_RING_WIDTH * 2,
              height: STATUS_DOT_SIZE + STATUS_RING_WIDTH * 2,
              right: size * 0.04,
              bottom: size * 0.04,
              backgroundColor: ringColor,
            },
          ]}>
          <View
            style={tailwind.style('rounded-full', statusColor, {
              width: STATUS_DOT_SIZE,
              height: STATUS_DOT_SIZE,
            })}
          />
        </View>
      ) : null}
    </>
  );

  const containerStyle = [
    tailwind.style('relative items-center justify-center bg-gray-100 rounded-full'),
    { width: size, height: size },
    styleAdapter(style),
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={i18n.t('SETTINGS.PROFILE_PICTURE_A11Y')}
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
