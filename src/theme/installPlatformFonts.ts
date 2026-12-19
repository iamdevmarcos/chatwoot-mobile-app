/* eslint-disable @typescript-eslint/no-require-imports */
import type { TextInputProps, TextProps } from 'react-native';

import type { platformFontStyle as PlatformFontStyle } from './platformFontStyle';

const { USE_PLATFORM_FONTS } = require('./fontPreset') as {
  USE_PLATFORM_FONTS: boolean;
};

const MARK = '__criaPlatformFont';

type Marked = { [MARK]?: boolean };

// Runs before expo/AppEntry. Every later `import { Text } from 'react-native'`
// copies these getters, so the switch covers the whole app, including libraries.
if (USE_PLATFORM_FONTS) {
  const React = require('react') as typeof import('react');
  const RN = require('react-native') as typeof import('react-native');
  const OriginalText = RN.Text;

  if (!(OriginalText as Marked)[MARK]) {
    const Ancestor = RN.unstable_TextAncestorContext;
    let resolveStyle: typeof PlatformFontStyle = () => undefined;
    const OriginalInput = RN.TextInput;

    const PatchedText = React.forwardRef<unknown, TextProps>(function PlatformText(props, ref) {
      const hasAncestor = React.useContext(Ancestor);
      return React.createElement(OriginalText, {
        ...props,
        style: resolveStyle(props.style, hasAncestor),
        ref,
      } as TextProps);
    });
    (PatchedText as Marked)[MARK] = true;

    const PatchedInput = React.forwardRef<unknown, TextInputProps>(
      function PlatformTextInput(props, ref) {
        return React.createElement(OriginalInput, {
          ...props,
          style: resolveStyle(props.style, false),
          ref,
        } as TextInputProps);
      },
    );
    (PatchedInput as Marked & { State?: TextInputProps }).State = (
      OriginalInput as { State?: TextInputProps }
    ).State;
    (PatchedInput as Marked)[MARK] = true;

    Object.defineProperty(RN, 'Text', {
      configurable: true,
      enumerable: true,
      get: () => PatchedText,
    });
    Object.defineProperty(RN, 'TextInput', {
      configurable: true,
      enumerable: true,
      get: () => PatchedInput,
    });

    resolveStyle = (require('./platformFontStyle') as typeof import('./platformFontStyle'))
      .platformFontStyle;

    const { APP_FONTS } = require('./fonts') as { APP_FONTS: Record<string, number> };
    const ExpoFont = require('expo-font') as {
      loadAsync?: (fonts: Record<string, number>) => Promise<void>;
    };
    // Start early. The navigator still waits for the same load before showing the app.
    void ExpoFont.loadAsync?.(APP_FONTS)?.catch(() => undefined);
  }
}
