import { useTailwind } from '@/theme/useTailwind';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import * as Application from 'expo-application';

import { AvailabilityStatus } from '@/types';
import i18n from 'i18n';
import { BottomSheetHeader, AvailabilityStatusList } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { HeaderSpacer, ScrollEdgeHeader, useScrollEdge } from '@/components-next/side-toolbar';
import { useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import type { SettingsStackParamList } from '@/navigation/stack/settingsStackTypes';
import { authActions } from '@/store/auth/authActions';
import { selectCurrentUserAvailability, selectUser } from '@/store/auth/authSelectors';
import { selectTheme } from '@/store/settings/settingsSelectors';
import { Theme } from '@/types/common/Theme';
import {
  AppearanceIcon,
  NotificationIcon,
  SwitchIcon,
  UserIcon,
  LockKeyholeIcon,
} from '@/svg-icons';
import { IOS_DESIGN, useHaptic, useSideTabBarLayout, useTabBarHeight } from '@/utils';
import AnalyticsHelper from '@/utils/analyticsUtils';
import { PROFILE_EVENTS } from '@/constants/analyticsEvents';
import { openURL } from '@/utils/urlUtils';
import { showToast } from '@/utils/toastUtils';

import { BRAND_LINKS, storeListingUrl } from './brandLinks';
import { SETTINGS_PUSH_FLAGS } from './notificationFlags';
import { DebugActions } from './components/DebugActions';
import {
  FlagIcon,
  PenIcon,
  ShieldIcon,
  SlidersIcon,
  StarIcon,
  UsersIcon,
} from './components/settingsGlyphs';
import { SettingsSection, SettingsSignOut } from './components/SettingsMenu';
import { SettingsHeader } from './SettingsHeader';
import { UserAvatar } from './components/UserAvatar';
import { useNotificationToggles } from './hooks/useNotificationToggles';
import { useSignOut } from './hooks/useSignOut';

const HEADER_AVATAR_SIZE = 84;
const appVersion = Application.nativeApplicationVersion;
const buildNumber = Application.nativeBuildVersion;
const appVersionDetails = buildNumber ? `${appVersion} (${buildNumber})` : appVersion;

const themeLabel = (theme: Theme) => {
  if (theme === 'light') {
    return i18n.t('SETTINGS.APPEARANCE_LIGHT');
  }
  if (theme === 'dark') {
    return i18n.t('SETTINGS.APPEARANCE_DARK');
  }
  return i18n.t('SETTINGS.APPEARANCE_SYSTEM');
};

const SettingsScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const dispatch = useAppDispatch();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const hasOverlayHeader = IOS_DESIGN || sideTabBar !== null;
  const scrollEdge = useScrollEdge();
  const [headerHeight, setHeaderHeight] = useState(0);
  const pageBackground = 'bg-gray-50';
  const hapticSelection = useHaptic();
  const { userAvailabilityStatusSheetRef, debugActionsSheetRef } = useRefsContext();
  const { isLoggingOut, confirmSignOut } = useSignOut();
  const notifications = useNotificationToggles();

  const savedAvailabilityStatus =
    (useSelector(selectCurrentUserAvailability) as AvailabilityStatus) || 'offline';
  const [pendingAvailability, setPendingAvailability] = useState<AvailabilityStatus | null>(null);
  const availabilityStatus = pendingAvailability ?? savedAvailabilityStatus;
  const user = useSelector(selectUser);
  const theme = useAppSelector(selectTheme) ?? 'system';
  const { name, email, avatar_url: avatarUrl, account_id: activeAccountId } = user || {};

  useEffect(() => {
    userAvailabilityStatusSheetRef.current?.dismiss();
  }, [availabilityStatus, userAvailabilityStatusSheetRef]);

  const openStatus = () => {
    hapticSelection?.();
    userAvailabilityStatusSheetRef.current?.present();
  };

  const changeAvailabilityStatus = (updatedStatus: string) => {
    AnalyticsHelper.track(PROFILE_EVENTS.TOGGLE_AVAILABILITY_STATUS, {
      from: availabilityStatus,
      to: updatedStatus,
    });
    setPendingAvailability(updatedStatus as AvailabilityStatus);
    dispatch(
      authActions.updateAvailability({
        profile: {
          availability: updatedStatus,
          account_id: activeAccountId != null ? String(activeAccountId) : '',
        },
      }),
    )
      .unwrap()
      .catch(() => showToast({ message: i18n.t('SETTINGS.AVAILABILITY_ERROR') }))
      .finally(() => setPendingAvailability(null));
  };

  const openLegal = () => {
    Alert.alert(i18n.t('SETTINGS.PRIVACY_AND_TERMS'), undefined, [
      {
        text: i18n.t('SETTINGS.PRIVACY_POLICY'),
        onPress: () => {
          void openURL({ URL: BRAND_LINKS.privacy });
        },
      },
      {
        text: i18n.t('SETTINGS.TERMS'),
        onPress: () => {
          void openURL({ URL: BRAND_LINKS.terms });
        },
      },
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
    ]);
  };

  const openFeedback = () => {
    const subject = encodeURIComponent(i18n.t('SETTINGS.FEEDBACK_SUBJECT'));
    void openURL({ URL: `mailto:${BRAND_LINKS.feedbackEmail}?subject=${subject}` });
  };

  const openStore = () => {
    Linking.openURL(storeListingUrl(Platform.OS, Application.applicationId)).catch(() => {
      showToast({ message: i18n.t('ERRORS.UNABLE_TO_OPEN_LINK') });
    });
  };

  const listContent = (
    <SafeAreaView
      edges={hasOverlayHeader ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']}
      style={tailwind.style('flex-1', pageBackground)}>
      {hasOverlayHeader ? null : <SettingsHeader />}
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={hasOverlayHeader ? scrollEdge.onScroll : undefined}
        scrollEventThrottle={16}
        scrollIndicatorInsets={hasOverlayHeader ? { top: headerHeight } : undefined}
        style={tailwind.style('flex-1', pageBackground)}
        contentContainerStyle={tailwind.style(`pb-[${tabBarHeight}px]`)}>
        {hasOverlayHeader ? <HeaderSpacer height={headerHeight} /> : null}
        <Animated.View style={tailwind.style('items-center pt-4 gap-3 px-6')}>
          <UserAvatar
            src={avatarUrl}
            name={name ?? ''}
            status={availabilityStatus}
            size={HEADER_AVATAR_SIZE}
            parentsBackground={pageBackground}
          />
          <Animated.View style={tailwind.style('items-center gap-1')}>
            <Animated.Text style={tailwind.style('text-[22px] font-inter-580-24 text-gray-950')}>
              {name}
            </Animated.Text>
            <Animated.Text
              style={tailwind.style('text-[15px] font-inter-420-20 text-gray-700 text-center')}>
              {email}
            </Animated.Text>
          </Animated.View>
        </Animated.View>

        <SettingsSection
          title={i18n.t('SETTINGS.ACCOUNT')}
          rows={[
            {
              key: 'accounts',
              title: i18n.t('SETTINGS.ACCOUNTS'),
              icon: <UsersIcon />,
              onPress: () => navigation.navigate('Accounts'),
            },
            {
              key: 'profile',
              title: i18n.t('SETTINGS.EDIT_PROFILE'),
              icon: <UserIcon />,
              onPress: () => navigation.navigate('EditProfile'),
            },
            {
              key: 'password',
              title: i18n.t('SETTINGS.CHANGE_PASSWORD'),
              icon: <LockKeyholeIcon />,
              onPress: () => navigation.navigate('ChangePassword'),
            },
          ]}
        />
        <SettingsSection
          title={i18n.t('SETTINGS.SERVICE')}
          rows={[
            {
              key: 'status',
              title: i18n.t('SETTINGS.STATUS'),
              icon: <SwitchIcon />,
              value: i18n.t(`AVAILABILITY.${availabilityStatus.toUpperCase()}`),
              onPress: openStatus,
            },
            {
              key: 'signature',
              title: i18n.t('SETTINGS.MESSAGE_SIGNATURE'),
              icon: <PenIcon />,
              onPress: () => navigation.navigate('MessageSignature'),
            },
          ]}
        />
        <SettingsSection
          title={i18n.t('SETTINGS.NOTIFICATIONS')}
          rows={[
            {
              key: 'new-conversation',
              title: i18n.t('SETTINGS.NOTIFICATION_NEW_CONVERSATION'),
              icon: <NotificationIcon />,
              checked: notifications.enabled(SETTINGS_PUSH_FLAGS.newConversation),
              disabled: !notifications.ready,
              onToggle: () => notifications.toggle(SETTINGS_PUSH_FLAGS.newConversation),
            },
            {
              key: 'assigned',
              title: i18n.t('SETTINGS.NOTIFICATION_ASSIGNED'),
              icon: <NotificationIcon />,
              checked: notifications.enabled(SETTINGS_PUSH_FLAGS.assignedToMe),
              disabled: !notifications.ready,
              onToggle: () => notifications.toggle(SETTINGS_PUSH_FLAGS.assignedToMe),
            },
            {
              key: 'assigned-message',
              title: i18n.t('SETTINGS.NOTIFICATION_ASSIGNED_MESSAGE'),
              icon: <NotificationIcon />,
              checked: notifications.enabled(SETTINGS_PUSH_FLAGS.assignedMessage),
              disabled: !notifications.ready,
              onToggle: () => notifications.toggle(SETTINGS_PUSH_FLAGS.assignedMessage),
            },
            {
              key: 'participating-message',
              title: i18n.t('SETTINGS.NOTIFICATION_PARTICIPATING_MESSAGE'),
              icon: <NotificationIcon />,
              checked: notifications.enabled(SETTINGS_PUSH_FLAGS.participatingMessage),
              disabled: !notifications.ready,
              onToggle: () => notifications.toggle(SETTINGS_PUSH_FLAGS.participatingMessage),
            },
            {
              key: 'mentions',
              title: i18n.t('SETTINGS.NOTIFICATION_MENTION'),
              icon: <NotificationIcon />,
              checked: notifications.enabled(SETTINGS_PUSH_FLAGS.mentions),
              disabled: !notifications.ready,
              onToggle: () => notifications.toggle(SETTINGS_PUSH_FLAGS.mentions),
            },
          ]}
        />
        <SettingsSection
          title={i18n.t('SETTINGS.APPEARANCE')}
          rows={[
            {
              key: 'theme',
              title: i18n.t('SETTINGS.THEME'),
              icon: <AppearanceIcon />,
              value: themeLabel(theme),
              onPress: () => navigation.navigate('Appearance'),
            },
          ]}
        />
        <SettingsSection
          title={i18n.t('SETTINGS.PRIVACY')}
          rows={[
            {
              key: 'legal',
              title: i18n.t('SETTINGS.PRIVACY_AND_TERMS'),
              icon: <ShieldIcon />,
              onPress: openLegal,
            },
            {
              key: 'permissions',
              title: i18n.t('SETTINGS.APP_PERMISSIONS'),
              icon: <SlidersIcon />,
              onPress: () => {
                void Linking.openSettings();
              },
            },
          ]}
        />
        <SettingsSection
          title={i18n.t('SETTINGS.HELP')}
          rows={[
            {
              key: 'feedback',
              title: i18n.t('SETTINGS.FEEDBACK'),
              icon: <FlagIcon />,
              onPress: openFeedback,
            },
            {
              key: 'rate',
              title: i18n.t('SETTINGS.RATE_APP'),
              icon: <StarIcon />,
              onPress: openStore,
            },
          ]}
        />
        <SettingsSignOut
          label={i18n.t('SETTINGS.LOGOUT')}
          disabled={isLoggingOut}
          onPress={confirmSignOut}
        />
        <Pressable
          style={tailwind.style('p-6 items-center gap-1')}
          onLongPress={() => debugActionsSheetRef.current?.present()}>
          <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-950')}>
            {Application.applicationName}
          </Text>
          <Text style={tailwind.style('text-sm text-gray-700 text-center italic')}>
            {i18n.t('SETTINGS.FOOTER_TAGLINE')}
          </Text>
          <Text style={tailwind.style('text-xs text-gray-700 pt-1')}>{appVersionDetails}</Text>
        </Pressable>
      </Animated.ScrollView>
      {hasOverlayHeader ? (
        <ScrollEdgeHeader
          scrollY={scrollEdge.scrollY}
          onHeightChange={setHeaderHeight}
          insetSides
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

  return listContent;
};

export default SettingsScreen;
