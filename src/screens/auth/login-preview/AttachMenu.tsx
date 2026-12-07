import React, { ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';

import {
  CheckGlyph,
  DocumentGlyph,
  ListGlyph,
  MediaGlyph,
  PinGlyph,
  SignatureGlyph,
} from './glyphs';

const INK = '#0C0C0C';
import { COLOR_BRAND } from '@/theme/brandColors';
const CANVAS = '#FFFFFF';
const HAIRLINE = '#E4E4E4';
const PRESSED = '#F4F4F4';
const ROW_HEIGHT = 44;
const MENU_RADIUS = 20;

export type AttachAction = 'document' | 'media' | 'location' | 'interactive' | 'signature';

const ACTIONS: { id: AttachAction; label: string; icon: (color: string) => ReactNode }[] = [
  { id: 'document', label: 'Documento', icon: color => <DocumentGlyph color={color} size={20} /> },
  {
    id: 'media',
    label: 'Fotos e vídeos',
    icon: color => <MediaGlyph color={color} size={20} />,
  },
  {
    id: 'location',
    label: 'Enviar localização',
    icon: color => <PinGlyph color={color} size={20} />,
  },
  {
    id: 'interactive',
    label: 'Enviar botões ou lista',
    icon: color => <ListGlyph color={color} size={20} />,
  },
  {
    id: 'signature',
    label: 'Assinatura de mensagem',
    icon: color => <SignatureGlyph color={color} size={20} />,
  },
];

interface AttachMenuProps {
  signatureOn: boolean;
  onSelect: (action: AttachAction) => void;
}

function MenuRow({
  label,
  selected,
  divided,
  onPress,
  leading,
}: {
  label: string;
  selected: boolean;
  divided: boolean;
  onPress: () => void;
  leading: ReactNode;
}) {
  return (
    <View>
      {divided ? (
        <View
          style={{
            height: 1,
            backgroundColor: HAIRLINE,
            marginHorizontal: 12,
            marginVertical: 4,
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="menuitem"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: ROW_HEIGHT,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: pressed ? PRESSED : CANVAS,
        })}>
        {leading}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            marginLeft: 12,
            color: INK,
            fontSize: 16,
            lineHeight: 22,
            fontFamily: selected ? 'Inter-600-20' : 'Inter-400-20',
          }}>
          {label}
        </Text>
        {selected ? <CheckGlyph color={COLOR_BRAND} /> : null}
      </Pressable>
    </View>
  );
}

export function AttachMenu({ signatureOn, onSelect }: AttachMenuProps) {
  const { width } = useWindowDimensions();
  const menuWidth = Math.min(300, width - 32);

  return (
    <View
      accessibilityRole="menu"
      style={{
        width: menuWidth,
        marginLeft: 8,
        marginBottom: 8,
        backgroundColor: CANVAS,
        borderRadius: MENU_RADIUS,
        borderWidth: 1,
        borderColor: HAIRLINE,
        overflow: 'hidden',
        paddingVertical: 6,
      }}>
      {ACTIONS.map(action => {
        const selected = action.id === 'signature' && signatureOn;
        const divided = action.id === 'signature';
        return (
          <MenuRow
            key={action.id}
            label={action.label}
            selected={selected}
            divided={divided}
            onPress={() => onSelect(action.id)}
            leading={action.icon(INK)}
          />
        );
      })}
    </View>
  );
}
