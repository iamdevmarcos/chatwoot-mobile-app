import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon, LogoSpinner } from '@/components-next';
import { ChevronLeft, CloseIcon, Overflow } from '@/svg-icons';
import i18n from '@/i18n';
import { connectivityMessage, isConnectivityError } from '@/utils/requestError';

import { ChecklistGlyph, CommercialGlyph, ContactGlyph, ScriptsGlyph } from './sidePanelIcons';
import type { SidePanelId } from './sidePanelTypes';

const CODE_PATTERN = /^[A-Z0-9_]+$/;

export const panelErrorText = (error: unknown, fallback: string) => {
  if (isConnectivityError(error)) return connectivityMessage();
  if (error instanceof Error && error.message && !CODE_PATTERN.test(error.message)) {
    return error.message;
  }
  return fallback;
};

type PanelHeaderProps = {
  title: string;
  onClose: () => void;
  onBack?: () => void;
  onMore?: () => void;
};

export const PanelHeader = ({ title, onClose, onBack, onMore }: PanelHeaderProps) => {
  const tailwind = useTailwind();
  const blue = tailwind.color('text-blue-800');
  return (
    <View
      style={tailwind.style('flex-row items-center px-3 h-14 border-b border-blackA-A3 bg-white')}>
      <Pressable
        onPress={onBack ?? onClose}
        hitSlop={8}
        accessibilityLabel={i18n.t('SIDE_PANEL.BACK')}
        style={tailwind.style('w-9 h-9 items-center justify-center')}>
        <Icon icon={<ChevronLeft stroke={tailwind.color('text-gray-950')} />} size={22} />
      </Pressable>
      <Text
        numberOfLines={1}
        style={tailwind.style('flex-1 text-[17px] font-inter-medium-24 text-gray-950')}>
        {title}
      </Text>
      {onMore ? (
        <Pressable
          onPress={onMore}
          hitSlop={8}
          accessibilityLabel={i18n.t('SIDE_PANEL.MORE')}
          style={tailwind.style('w-9 h-9 items-center justify-center')}>
          <Icon icon={<Overflow stroke={blue} />} size={20} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onClose}
        hitSlop={8}
        accessibilityLabel={i18n.t('SIDE_PANEL.CLOSE')}
        style={tailwind.style('w-9 h-9 items-center justify-center')}>
        <Icon icon={<CloseIcon stroke={blue} strokeWidth={1.6} />} size={22} />
      </Pressable>
    </View>
  );
};

type AccordionCardProps = {
  title: string;
  open: boolean;
  onToggle: () => void;
  bleed?: boolean;
  children?: React.ReactNode;
};

export const AccordionCard = ({
  title,
  open,
  onToggle,
  bleed = false,
  children,
}: AccordionCardProps) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('bg-gray-100 rounded-2xl overflow-hidden')}>
      <Pressable
        onPress={onToggle}
        style={tailwind.style('flex-row items-center justify-between px-4 py-3.5')}>
        <Text style={tailwind.style('text-[15px] font-inter-420-20 text-gray-950')}>{title}</Text>
        <Text style={tailwind.style('text-lg font-inter-medium-24 text-blue-800')}>
          {open ? '−' : '+'}
        </Text>
      </Pressable>
      {open ? <View style={tailwind.style(bleed ? 'pb-3' : 'px-3 pb-3')}>{children}</View> : null}
    </View>
  );
};

export const PanelSpinner = () => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-1 items-center justify-center')}>
      <LogoSpinner />
    </View>
  );
};

export const PanelEmpty = ({ title, body }: { title: string; body?: string }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-1 items-center justify-center px-8')}>
      <Text style={tailwind.style('text-base font-inter-medium-24 text-gray-950 text-center')}>
        {title}
      </Text>
      {body ? (
        <Text style={tailwind.style('mt-2 text-sm text-gray-700 text-center leading-5')}>
          {body}
        </Text>
      ) : null}
    </View>
  );
};

export const OutlineAction = ({
  label,
  onPress,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={tailwind.style(
        'self-center flex-row items-center gap-1.5 px-3 h-8 rounded-lg border border-blue-800',
        disabled ? 'opacity-40' : '',
      )}>
      {icon}
      <Text style={tailwind.style('text-[13px] font-inter-medium-24 text-blue-800')}>{label}</Text>
    </Pressable>
  );
};

const RAIL_ITEMS: { id: SidePanelId; labelKey: string; icon: React.ReactNode }[] = [
  { id: 'contact', labelKey: 'SIDE_PANEL.CONTACT', icon: <ContactGlyph /> },
  { id: 'salesMethod', labelKey: 'SIDE_PANEL.SALES_METHOD', icon: <ChecklistGlyph /> },
  { id: 'commercial', labelKey: 'SIDE_PANEL.COMMERCIAL', icon: <CommercialGlyph /> },
  { id: 'scripts', labelKey: 'SIDE_PANEL.SCRIPTS', icon: <ScriptsGlyph /> },
];

export const SideRail = ({
  onSelect,
  showSalesMethod,
}: {
  onSelect: (panel: SidePanelId) => void;
  showSalesMethod: boolean;
}) => {
  const tailwind = useTailwind();
  const items = RAIL_ITEMS.filter(item => showSalesMethod || item.id !== 'salesMethod');
  return (
    <View pointerEvents="box-none" style={tailwind.style('absolute right-0 top-[22%] z-10')}>
      <View
        style={tailwind.style(
          'bg-white border border-r-0 border-blackA-A4 rounded-l-xl py-0.5 shadow-sm',
        )}>
        {items.map(item => (
          <Pressable
            key={item.id}
            onPress={() => onSelect(item.id)}
            accessibilityLabel={i18n.t(item.labelKey)}
            style={tailwind.style('w-8 h-9 items-center justify-center')}>
            {item.icon}
          </Pressable>
        ))}
      </View>
    </View>
  );
};
