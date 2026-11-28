import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface GlyphProps {
  color: string;
  size?: number;
}

export function MenuDotsGlyph({ color, size = 18 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx="6" cy="12" r="1.6" />
      <Circle cx="12" cy="12" r="1.6" />
      <Circle cx="18" cy="12" r="1.6" />
    </Svg>
  );
}

export function CameraGlyph({ color, size = 18 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.2 8.2h2.1l1.2-1.8h9l1.2 1.8h2.1c.9 0 1.6.7 1.6 1.6v8.1c0 .9-.7 1.6-1.6 1.6H4.2c-.9 0-1.6-.7-1.6-1.6V9.8c0-.9.7-1.6 1.6-1.6z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="13.2" r="2.7" stroke={color} strokeWidth={1.7} />
    </Svg>
  );
}

export function PlusGlyph({ color, size = 18 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5.5v13M5.5 12h13" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function SearchGlyph({ color, size = 16 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="6.2" stroke={color} strokeWidth={2} />
      <Path d="M16 16.5L20 20.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function PhoneGlyph({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8.2 4.2c.3 0 .6.2.7.5l.9 2.2c.1.3 0 .6-.3.8l-1.1.8c-.2.2-.3.5-.2.8.8 1.6 2.1 2.9 3.7 3.7.3.1.6 0 .8-.2l.8-1.1c.2-.3.5-.4.8-.3l2.2.9c.3.1.5.4.5.7v1.7c0 .5-.4.9-.9.9C10.4 15.6 5.4 10.6 5.4 5.1c0-.5.4-.9.9-.9h1.9z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function UpdatesGlyph({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5.2A6.8 6.8 0 1 0 18.6 10"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <Path
        d="M18.8 5.2v4.2h-4.2"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CommunitiesGlyph({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="9" cy="9" r="2.2" stroke={color} strokeWidth={1.6} />
      <Circle cx="15.5" cy="9.5" r="1.8" stroke={color} strokeWidth={1.6} />
      <Path
        d="M4.8 17.2c.5-2.2 2.2-3.4 4.2-3.4s3.7 1.2 4.2 3.4"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M13.4 14.2c.8-.5 1.8-.7 2.6-.5 1.4.3 2.4 1.5 2.8 3.2"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MicGlyph({ color, size = 20 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 15.2a3.2 3.2 0 0 0 3.2-3.2V7.2a3.2 3.2 0 1 0-6.4 0v4.8a3.2 3.2 0 0 0 3.2 3.2z"
        stroke={color}
        strokeWidth={1.8}
      />
      <Path
        d="M7 11.2a5 5 0 0 0 10 0M12 16.2V20"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SendGlyph({ color, size = 18 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M4.2 11.2 19.5 4.6c.7-.3 1.4.4 1.1 1.1l-6.6 15.3c-.3.8-1.4.8-1.7 0l-2.2-6.2-6.2-2.2c-.8-.3-.8-1.4 0-1.4z" />
    </Svg>
  );
}

export function StickerGlyph({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8 14.2c.6.8 1.6 1.3 2.8 1.3 1.6 0 2.9-1 3.4-2.4"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Circle cx="9" cy="10" r="0.9" fill={color} />
      <Circle cx="15" cy="10" r="0.9" fill={color} />
      <Path
        d="M12 4.2a7.8 7.8 0 1 0 5.6 13.2L12 12V4.2z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CaretGlyph({ color, size = 10 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <Path d="M2.5 4.5 6 8l3.5-3.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function ChatsGlyph({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 16.5l-1.6 2.2c-.2.3.1.7.5.6L8 18.2c.8.3 1.6.4 2.5.4 4.4 0 8-3 8-6.6S14.9 5.4 10.5 5.4 2.5 8.4 2.5 12c0 1.7.7 3.2 1.9 4.4"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
