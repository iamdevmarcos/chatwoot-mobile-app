import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo } from 'react';
import { ImageSourcePropType, Keyboard, Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from '@/components-next';
import { ChevronLeft, CloseIcon, Overflow, BotIcon, SLAIcon } from '@/svg-icons';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { ChatDropdownMenu, DashboardList } from './DropdownMenu';
import { SLAEvent } from '@/types/common';
import { useRefsContext } from '@/context';
import { SlaEvents } from './SlaEvents';
import { IOS_DESIGN, useSideTabBarLayout } from '@/utils';
import { useIsInDetailPane, useSplitView } from '@/navigation/split/SplitViewContext';
import { useSideToolbar } from '@/context';
import { SideToolbarButton } from '@/components-next/side-toolbar';
import { usePaneRightInset } from '@/navigation/split/usePaneRightInset';
import { useIsColumnOpen } from '@/navigation/split/columnOpenStore';
import { CHAT_HEADER_HEIGHT, useFloatingHeaderInset } from '../../useFloatingHeaderInset';
import { ContactPill } from './ContactPill';
import { FloatingSlaPill } from './FloatingSlaPill';
import { HeaderFade } from './HeaderFade';
import { HeaderGlass } from './HeaderGlass';
import { HeaderIconButton } from './HeaderIconButton';

type ChatHeaderProps = {
  name: string;
  imageSrc: ImageSourcePropType;
  inboxName?: string;
  channelIcon?: React.ReactNode;
  isSlaMissed?: boolean;
  hasSla?: boolean;
  slaType?: string;
  slaEvents?: SLAEvent[];
  dashboardsList: DashboardList[];
  statusText?: string;
  slaTime?: string;
  onBackPress: () => void;
  onContactDetailsPress: () => void;
  showAiStatus?: boolean;
  onOpenAiStatus?: () => void;
};

const TOOLBAR_STROKE = 1.5;

const SLA_SHEET_SIZE = IOS_DESIGN
  ? { autoSize: true, maxWidth: 440 }
  : { detents: [0.36], maxWidth: 440 };

export const ChatHeader = ({
  name,
  imageSrc,
  inboxName,
  channelIcon,
  slaEvents,
  isSlaMissed,
  hasSla,
  slaType,
  statusText,
  slaTime,
  dashboardsList,
  onBackPress,
  onContactDetailsPress,
  showAiStatus = false,
  onOpenAiStatus,
}: ChatHeaderProps) => {
  const tailwind = useTailwind();
  const { slaEventsSheetRef } = useRefsContext();

  const floatingInset = useFloatingHeaderInset();
  const isInPane = useIsInDetailPane();
  const sideTabBar = useSideTabBarLayout();
  const hasSideToolbar = isInPane || sideTabBar !== null;
  const paneRightInset = usePaneRightInset();
  const paneMenuList = dashboardsList;
  const splitView = useSplitView();
  const isColumnOpen = useIsColumnOpen();
  const isContactOpen = isColumnOpen ?? !!splitView?.isSecondaryOpen;
  const toolbarItems = useMemo(
    () =>
      isContactOpen ? (
        <SideToolbarButton
          icon={
            <ChevronLeft stroke={tailwind.color('text-gray-950')} strokeWidth={TOOLBAR_STROKE} />
          }
          iconSize={24}
          onPress={() => splitView?.closeSecondary()}
          accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
        />
      ) : (
        <>
          {isInPane ? (
            <SideToolbarButton
              icon={<CloseIcon stroke={tailwind.color('text-gray-950')} strokeWidth={1.2} />}
              iconSize={28}
              onPress={onBackPress}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.CLOSE')}
            />
          ) : (
            <SideToolbarButton
              icon={
                <ChevronLeft
                  stroke={tailwind.color('text-gray-950')}
                  strokeWidth={TOOLBAR_STROKE}
                />
              }
              iconSize={24}
              onPress={onBackPress}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
            />
          )}
          {showAiStatus && onOpenAiStatus ? (
            <SideToolbarButton
              icon={
                <BotIcon stroke={tailwind.color('text-gray-950')} strokeWidth={TOOLBAR_STROKE} />
              }
              iconSize={24}
              onPress={onOpenAiStatus}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.AI_STATUS.TRIGGER')}
            />
          ) : null}
          <ChatDropdownMenu dropdownMenuList={paneMenuList} plainTrigger>
            <SideToolbarButton
              icon={<Overflow stroke={tailwind.color('text-gray-950')} strokeWidth={1.3} />}
              iconSize={26}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.MORE')}
            />
          </ChatDropdownMenu>
        </>
      ),
    [
      isContactOpen,
      splitView,
      isInPane,
      onBackPress,
      showAiStatus,
      onOpenAiStatus,
      paneMenuList,
      tailwind,
    ],
  );
  const actionsInToolbar = useSideToolbar(toolbarItems, hasSideToolbar) && hasSideToolbar;

  const toggleSlaEventsSheet = () => {
    Keyboard.dismiss();
    slaEventsSheetRef.current?.present();
  };

  if (actionsInToolbar) {
    return (
      <Animated.View>
        <Animated.View
          style={[
            tailwind.style('flex-row items-center gap-3 px-4 pt-0.5 pb-3'),
            { paddingRight: 16 + paneRightInset },
          ]}>
          <ContactPill
            name={name}
            imageSrc={imageSrc}
            inboxName={inboxName}
            channelIcon={channelIcon}
            onPress={onContactDetailsPress}
          />
          <Animated.View style={tailwind.style('flex-1')} />
          {hasSla ? (
            <Pressable
              hitSlop={8}
              onPress={toggleSlaEventsSheet}
              accessibilityRole="button"
              style={tailwind.style('flex-row items-center gap-1')}>
              <Icon icon={<SLAIcon color={isSlaMissed ? '#E13D45' : '#858585'} />} size={16} />
              {slaType ? (
                <Animated.Text
                  style={tailwind.style(
                    'text-[15px] font-inter-medium-24',
                    isSlaMissed ? 'text-ruby-800' : 'text-gray-950',
                  )}>
                  {slaTime ? `${slaType}: ${slaTime}` : slaType}
                </Animated.Text>
              ) : null}
            </Pressable>
          ) : null}
        </Animated.View>
        <Sheet ref={slaEventsSheetRef} {...SLA_SHEET_SIZE}>
          <SlaEvents slaEvents={slaEvents} statusText={statusText ?? ''} isMissed={isSlaMissed} />
        </Sheet>
      </Animated.View>
    );
  }

  const slaLabel = hasSla && slaType ? (slaTime ? `${slaType}: ${slaTime}` : slaType) : null;
  const iconColor = tailwind.color('text-gray-950');

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        tailwind.style('z-10'),
        floatingInset > 0 && [
          tailwind.style('absolute top-0 left-0 right-0'),
          { paddingTop: floatingInset - CHAT_HEADER_HEIGHT },
        ],
      ]}>
      {floatingInset > 0 ? <HeaderFade height={floatingInset} /> : null}
      <Animated.View
        pointerEvents="box-none"
        style={tailwind.style('flex-row items-center gap-2 px-3 pt-1 pb-2')}>
        <Animated.View>
          <HeaderGlass />
          <HeaderIconButton
            icon={<ChevronLeft stroke={iconColor} strokeWidth={2} />}
            onPress={onBackPress}
            accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
          />
        </Animated.View>
        <Animated.View pointerEvents="box-none" style={tailwind.style('flex-1 flex-row')}>
          <ContactPill
            name={name}
            imageSrc={imageSrc}
            inboxName={inboxName}
            channelIcon={channelIcon}
            onPress={onContactDetailsPress}
          />
        </Animated.View>
        <Animated.View style={tailwind.style('flex-row')}>
          <HeaderGlass />
          {showAiStatus && onOpenAiStatus ? (
            <HeaderIconButton
              icon={<BotIcon stroke={iconColor} strokeWidth={TOOLBAR_STROKE} />}
              onPress={onOpenAiStatus}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.AI_STATUS.TRIGGER')}
            />
          ) : null}
          <ChatDropdownMenu dropdownMenuList={dashboardsList} plainTrigger>
            <HeaderIconButton
              icon={<Overflow stroke={iconColor} strokeWidth={TOOLBAR_STROKE} />}
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.MORE')}
            />
          </ChatDropdownMenu>
        </Animated.View>
      </Animated.View>
      {slaLabel ? (
        <FloatingSlaPill label={slaLabel} isMissed={!!isSlaMissed} onPress={toggleSlaEventsSheet} />
      ) : null}
      <Sheet ref={slaEventsSheetRef} {...SLA_SHEET_SIZE}>
        <SlaEvents slaEvents={slaEvents} statusText={statusText ?? ''} isMissed={isSlaMissed} />
      </Sheet>
    </Animated.View>
  );
};
