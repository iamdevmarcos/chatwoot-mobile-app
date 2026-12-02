import React from 'react';
import { ViewProps } from 'react-native';

import { LogoSpinner } from '@/components-next/logo-spinner';

interface SpinnerProps extends Pick<ViewProps, 'style'> {
  size: number;
  stroke?: string;
}

export const Spinner = (props: SpinnerProps) => {
  const { size, style, stroke } = props;
  return <LogoSpinner size={size} color={stroke ?? '#231F20'} style={style} />;
};