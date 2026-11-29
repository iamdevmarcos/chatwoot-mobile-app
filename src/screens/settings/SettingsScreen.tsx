import { useTailwind } from '@/theme/useTailwind';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  StatusBar,
  Text,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useSelector } from 'react-redux';
import * as Application from 'expo-application';
import { AvailabilityStatus } from '@/types';

import { RecentSearches } from '@/screens/search/utils/recentSearches';
import i18n from 'i18n';

import { BottomSheetHeader, Button, AvailabilityStatusList, SettingsList } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { UserAvatar } from './components/UserAvatar';

import { useRefsContext } from '@/context';
import { ChatIcon, PhoneOutlineIcon, SwitchIcon } from '@/svg-icons';
import { GenericListType } from '@/types';

import {
  IOS_DESIGN,
  useHaptic,
  useIsSplitLayout,
  useSideTabBarLayout,
  useTabBarHeight,
} from '@/utils';
import { HeaderSpacer, ScrollEdgeHeader, useScrollEdge } from '@/components-next/side-toolbar';
import { SettingsHeader } from './SettingsHeader';
import { DebugActions } from './components/DebugActions';
import { WorkPausedNote } from './components/WorkPausedNote';
import { useWorkPreferences } from './hooks/useWorkPreferences';
import { useProfileAvatar } from './hooks/useProfileAvatar';
import {
  selectCurrentUserAvailability,
  selectSupportsWorkPreferences,
  selectUser,
} from '@/store/auth/authSelectors';
import { logout } from '@/store/auth/authSlice';
import { authActions } from '@/store/auth/authActions';
import { selectIsChatwootCloud, selectPushToken } from '@/store/settings/settingsSelectors';
import { settingsActions } from '@/store/settings/settingsActions';

import AnalyticsHelper from '@/utils/analyticsUtils';
import { PROFILE_EVENTS } from '@/constants/analyticsEvents';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { isVoiceCallEnabled } from '@/utils/inboxUtils';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { showToast } from '@/utils/toastUtils';
import { PaneHeader } from '@/navigation/split/PaneHeader';
import { PageHeader } from '@/navigation/split/PageHeader';
import { SwipeBackPage } from '@/navigation/split/SwipeBackPage';
import { getVoipToken } from '@/services/voice/chatwootCalls';
import { callActions } from '@/store/call/callActions';

const appName = Application.applicationName;
const appVersion = Application.nativeApplicationVersion;

const buildNumber = Application.nativeBuildVersion;
const appVersionDetails = buildNumber ? `${appVersion} (${buildNumber})` : appVersion;

type SettingsPane = 'availability';

const SettingsScreen = () => {
  const tailwind = useTailwind();
  const isSplit = useIsSplitLayout();
  const { width } = useWindowDimensions();
  const [pane] = useState<SettingsPane>('availability');
  const [iosPage, setIosPage] = useState<SettingsPane | null>(null);
  const openPane = (next: SettingsPane, openSheetInstead: () => void) => () => {
    if (isSplit) {
      hapticSelection?.();
    } else if (IOS_DESIGN) {
      hapticSelection?.();
      setIosPage(next);
    } else {
      openSheetInstead();
    }
  };
  const dispatch = useAppDispatch();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const hasOverlayHeader = IOS_DESIGN || sideTabBar !== null;
  const scrollEdge = useScrollEdge();
  const [headerHeight, setHeaderHeight] = useState(0);
  const pageBackground = IOS_DESIGN && !isSplit ? 'bg-gray-50' : 'bg-white';
  const savedAvailabilityStatus =
    (useSelector(selectCurrentUserAvailability) as AvailabilityStatus) || 'offline';
  const [pendingAvailability, setPendingAvailability] = useState<AvailabilityStatus | null>(null);
  const availabilityStatus = pendingAvailability ?? savedAvailabilityStatus;

  const user = useSelector(selectUser);
  const {
    name,
    email,
    avatar_url: avatarUrl,
    account_id: activeAccountId,
  } = user || {};

  const { displayAvatarUrl, isUpdatingAvatar, openPhotoOptions } = useProfileAvatar(avatarUrl);

  const pushToken = useAppSelector(selectPushToken);

  const isChatwootCloud = useAppSelector(selectIsChatwootCloud);
  const hasVoiceInbox = useAppSelector(state => selectAllInboxes(state).some(isVoiceCallEnabled));
  const supportsWorkPreferences = useAppSelector(selectSupportsWorkPreferences);
  const showWorkPreferences = hasVoiceInbox && supportsWorkPreferences;
  const isOnline = availabilityStatus === 'online';
  const {
    preferences: workPreferences,
    isLocked: isWorkPreferenceLocked,
    toggle: toggleWorkPreference,
  } = useWorkPreferences();

  const chatwootInstance = isChatwootCloud ? `${appName} cloud` : `${appName} self-hosted`;

  const { userAvailabilityStatusSheetRef, debugActionsSheetRef } = useRefsContext();

  const hapticSelection = useHaptic();

  const openSheet = () => {
    hapticSelection?.();
    userAvailabilityStatusSheetRef.current?.present();
  };

  const changeAvailabilityStatus = (updatedStatus: string) => {
    AnalyticsHelper.track(PROFILE_EVENTS.TOGGLE_AVAILABILITY_STATUS, {
      from: availabilityStatus,
      to: updatedStatus,
    });
    const payload = { profile: { availability: updatedStatus, account_id: activeAccountId } };
    setPendingAvailability(updatedStatus as AvailabilityStatus);
    // TODO: Fix this later
    // @ts-expect-error TODO: Fix typing for dispatch
    dispatch(authActions.updateAvailability(payload))
      .unwrap()
      .catch(() => showToast({ message: i18n.t('SETTINGS.AVAILABILITY_ERROR') }))
      .finally(() => setPendingAvailability(null));
  };

  useEffect(() => {
    userAvailabilityStatusSheetRef.current?.dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availabilityStatus]);

  const performLogout = useCallback(async () => {
    setIsLoggingOut(true);
    await dispatch(callActions.endLocalCalls()).catch(() => {});
    await AsyncStorage.removeItem('cwCookie');
    await RecentSearches.clearAll();
    await dispatch(settingsActions.removeDevice({ pushToken }));
    const voipToken = getVoipToken();
    if (voipToken) await dispatch(settingsActions.removeDevice({ pushToken: voipToken }));
    await dispatch(authActions.signOut())
      .unwrap()
      .catch(() => {});
    dispatch(logout());
  }, [dispatch, pushToken]);

  const onClickLogout = useCallback(() => {
    Alert.alert(i18n.t('SETTINGS.LOGOUT_TITLE'), i18n.t('SETTINGS.LOGOUT_MESSAGE'), [
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SETTINGS.LOGOUT'),
        style: 'destructive',
        onPress: () => {
          void performLogout();
        },
      },
    ]);
  }, [performLogout]);

  const availabilityList: GenericListType[] = [
    {
      hasChevron: true,
      title: i18n.t('SETTINGS.STATUS'),
      icon: <SwitchIcon />,
      subtitle: i18n.t(`AVAILABILITY.${availabilityStatus.toUpperCase()}`),
      subtitleType: 'light',
      isSelected: isSplit && pane === 'availability',
      onPressListItem: openPane('availability', openSheet),
    },
    {
      title: i18n.t('SETTINGS.RECEIVE_CONVERSATIONS'),
      icon: <ChatIcon />,
      checked: workPreferences.accepts_conversations,
      disabled: !showWorkPreferences,
      inactive: !isOnline,
      locked: isWorkPreferenceLocked('accepts_conversations'),
      onPressListItem: () => toggleWorkPreference('accepts_conversations'),
    },
    {
      title: i18n.t('SETTINGS.RECEIVE_VOICE_CALLS'),
      icon: <PhoneOutlineIcon stroke="#858585" />,
      checked: workPreferences.accepts_calls,
      disabled: !showWorkPreferences,
      inactive: !isOnline,
      locked: isWorkPreferenceLocked('accepts_calls'),
      onPressListItem: () => toggleWorkPreference('accepts_calls'),
    },
  ];

  const listContent = (
    <SafeAreaView
      edges={
        hasOverlayHeader
          ? isSplit
            ? ['left', 'bottom']
            : ['left', 'right', 'bottom']
          : isSplit
            ? ['top', 'left', 'bottom']
            : undefined
      }
      style={tailwind.style('flex-1 font-inter-normal-20', pageBackground)}>
      <StatusBar
        translucent
        backgroundColor={tailwind.color('bg-white')}
        barStyle={tailwind.isDark ? 'light-content' : 'dark-content'}
      />
      {hasOverlayHeader ? null : <SettingsHeader />}
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={hasOverlayHeader ? scrollEdge.onScroll : undefined}
        scrollEventThrottle={16}
        scrollIndicatorInsets={hasOverlayHeader ? { top: headerHeight } : undefined}
        contentContainerStyle={tailwind.style(`pb-[${tabBarHeight - 1}px]`)}>
        {hasOverlayHeader ? <HeaderSpacer height={headerHeight} /> : null}
        <Animated.View style={tailwind.style('flex justify-center items-center pt-4 gap-4')}>
          <UserAvatar
            src={displayAvatarUrl}
            name={name}
            status={availabilityStatus}
            parentsBackground={pageBackground}
            onPress={openPhotoOptions}
            isUpdating={isUpdatingAvatar}
          />
          <Animated.View style={tailwind.style('flex flex-col items-center gap-1')}>
            <Animated.Text style={tailwind.style('text-[22px] font-inter-580-24 text-gray-950')}>
              {name}
            </Animated.Text>
            <Animated.Text
              style={tailwind.style(
                'text-[15px] font-inter-420-20 leading-[17.25px] text-gray-900',
              )}>
              {email}
            </Animated.Text>
          </Animated.View>
        </Animated.View>
        <Animated.View style={tailwind.style('pt-6')}>
          <SettingsList sectionTitle={i18n.t('SETTINGS.AVAILABILITY')} list={availabilityList} />
          {showWorkPreferences && !isOnline && <WorkPausedNote />}
        </Animated.View>
        <Animated.View style={tailwind.style('pt-6 mx-4')}>
          <Button
            variant="secondary"
            text={i18n.t('SETTINGS.LOGOUT')}
            isDestructive
            disabled={isLoggingOut}
            isLoading={isLoggingOut}
            handlePress={onClickLogout}
          />
        </Animated.View>
        <Pressable
          style={tailwind.style('p-4 items-center')}
          onLongPress={() => debugActionsSheetRef.current?.present()}>
          <Text style={tailwind.style('text-sm text-gray-700 ')}>
            {`${chatwootInstance} ${appVersionDetails}`}
          </Text>
        </Pressable>
      </Animated.ScrollView>
      {hasOverlayHeader ? (
        <ScrollEdgeHeader
          scrollY={scrollEdge.scrollY}
          onHeightChange={setHeaderHeight}
          insetSides={!isSplit}
          background={pageBackground}>
          <SettingsHeader />
        </ScrollEdgeHeader>
      ) : null}
      <Sheet ref={userAvailabilityStatusSheetRef} height={190}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.SET_AVAILABILITY')} />
        <AvailabilityStatusList
          changeAvailabilityStatus={changeAvailabilityStatus}
          availabilityStatus={availabilityStatus}
        />
      </Sheet>
      <Sheet ref={debugActionsSheetRef} detents={[0.36]}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.DEBUG_ACTIONS')} />
        <DebugActions />
      </Sheet>
    </SafeAreaView>
  );

  const availabilityPaneTitle = i18n.t('SETTINGS.SET_AVAILABILITY');

  const availabilityPaneCard = (
    <View style={tailwind.style('rounded-[13px] bg-white overflow-hidden')}>
      <AvailabilityStatusList
        changeAvailabilityStatus={changeAvailabilityStatus}
        availabilityStatus={availabilityStatus}
      />
    </View>
  );

  return (
    <View style={tailwind.style('flex-1 flex-row bg-white')}>
      <View
        style={
          isSplit ? { width: Math.max(320, Math.round(width * 0.4)) } : tailwind.style('flex-1')
        }>
        {listContent}
      </View>
      {isSplit ? (
        <>
          <View style={tailwind.style('w-[1px] bg-blackA-A3')} />
          <SafeAreaView
            edges={['top', 'right', 'bottom']}
            style={tailwind.style('flex-1 bg-gray-50')}>
            <PaneHeader title={availabilityPaneTitle} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={tailwind.style('px-4 pt-2', `pb-[${tabBarHeight}px]`)}>
              {availabilityPaneCard}
            </ScrollView>
          </SafeAreaView>
        </>
      ) : null}
      {!isSplit && IOS_DESIGN && iosPage ? (
        <Animated.View
          entering={SlideInRight.duration(280)}
          exiting={SlideOutRight.duration(240)}
          style={tailwind.style('absolute inset-0')}>
          <SwipeBackPage
            onBack={() => setIosPage(null)}
            style={tailwind.style('flex-1 bg-gray-50')}>
            <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1')}>
              <PageHeader title={availabilityPaneTitle} onBack={() => setIosPage(null)} />
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={tailwind.style('px-4 pt-2', `pb-[${tabBarHeight}px]`)}>
                {availabilityPaneCard}
              </ScrollView>
            </SafeAreaView>
          </SwipeBackPage>
        </Animated.View>
      ) : null}
    </View>
  );
};

export default SettingsScreen;