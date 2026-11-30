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

import { styleAdapter } from '@/utils';
import { CameraIcon } from '@/svg-icons';
import i18n from 'i18n';

const AVATAR_SIZE = 144;
const AVATAR_RADIUS = AVATAR_SIZE / 2;
const CAMERA_BADGE_SIZE = 30;
const CAMERA_ICON_SIZE = 16;
const CAMERA_RING_WIDTH = 2.5;
const BADGE_CENTER_OFFSET = AVATAR_RADIUS * 0.146;
const CAMERA_BADGE_EDGE = BADGE_CENTER_OFFSET - CAMERA_BADGE_SIZE / 2;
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
      style={tailwind.style('rounded-full', { width: AVATAR_SIZE, height: AVATAR_SIZE })}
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
}

export const UserAvatar: React.FC<Partial<UserAvatarProps>> = props => {
  const tailwind = useTailwind();
  const {
    name,
    src,
    parentsBackground = 'text-white',
    onPress,
    isUpdating = false,
    style,
    ...boxProps
  } = props;

  const ringColor = tailwind.color(parentsBackground) ?? '#FFFFFF';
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
          pointerEvents="none"
          style={[
            tailwind.style(
              'absolute items-center justify-center rounded-full bg-gray-900',
            ),
            {
              width: CAMERA_BADGE_SIZE,
              height: CAMERA_BADGE_SIZE,
              right: CAMERA_BADGE_EDGE,
              bottom: CAMERA_BADGE_EDGE,
              borderWidth: CAMERA_RING_WIDTH,
              borderColor: ringColor,
            },
          ]}>
          <View style={{ width: CAMERA_ICON_SIZE, height: CAMERA_ICON_SIZE }}>
            <CameraIcon stroke="#FFFFFF" />
          </View>
        </View>
      ) : null}
    </>
  );

  const containerStyle = [
    tailwind.style('relative items-center justify-center bg-gray-100 rounded-full'),
    { width: AVATAR_SIZE, height: AVATAR_SIZE },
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