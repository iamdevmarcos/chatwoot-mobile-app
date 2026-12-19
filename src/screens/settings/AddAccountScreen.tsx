import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button, Icon } from '@/components-next';

import { EMAIL_REGEX } from '@/constants';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { SettingsStackParamList } from '@/navigation/stack/settingsStackTypes';
import { authActions } from '@/store/auth/authActions';
import { selectAuthHeaders, selectUser } from '@/store/auth/authSelectors';
import { clearMfaToken } from '@/store/auth/authSlice';
import { selectPushToken } from '@/store/settings/settingsSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { publicUser } from '@/store/sessions/sessionRegistry';
import { selectSavedSessions, upsertSession } from '@/store/sessions/sessionsSlice';
import { EyeIcon, EyeSlash } from '@/svg-icons';

import { AccountMark } from './account-switcher/AccountMark';
import { clearScopedData, ongoingCallAccountId } from '@/utils/accountUtils';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';
import { showMfaSetupRequiredAlert } from '@/screens/auth/utils/mfaSetupRequiredAlert';
import { selectInstallationUrl } from '@/store/settings/settingsSelectors';

import { ProfileField } from './components/ProfileField';
import { SettingsSubpage } from './components/SettingsSubpage';

type FieldError = 'email' | 'email-invalid' | 'password' | null;

const validateLogin = (email: string, password: string): FieldError => {
  if (!email.trim()) {
    return 'email';
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return 'email-invalid';
  }
  if (!password) {
    return 'password';
  }
  return null;
};

const AddAccountScreen = () => {
  const tailwind = useTailwind();
  const ink = tailwind.isDark ? '#F4F4F4' : '#0C0C0C';
  const muted = tailwind.isDark ? '#C8C8C8' : '#3A3A3A';
  const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const route = useRoute<RouteProp<SettingsStackParamList, 'AddAccount'>>();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectUser);
  const currentHeaders = useAppSelector(selectAuthHeaders);
  const pushToken = useAppSelector(selectPushToken);
  const installationUrl = useAppSelector(selectInstallationUrl);
  const savedSessions = useAppSelector(selectSavedSessions);
  const presetEmail = route.params?.email?.trim().toLowerCase();
  const renewing =
    savedSessions.find(session => session.user.email.toLowerCase() === presetEmail) ?? null;
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setEmail(route.params?.email ?? '');
      setPassword('');
      setEmailError('');
      setPasswordError('');
      setShowPassword(false);
    }, [route.params?.email]),
  );

  const restorePush = () => {
    if (pushToken && currentHeaders) {
      void dispatch(settingsActions.saveDeviceDetails());
    }
  };

  const enter = async (confirmReplacement: boolean, releasedPush: boolean) => {
    const problem = validateLogin(email, password);
    setEmailError(
      problem === 'email'
        ? i18n.t('SETTINGS.ACCOUNTS_EMAIL_REQUIRED')
        : problem === 'email-invalid'
          ? i18n.t('SETTINGS.ACCOUNTS_EMAIL_INVALID')
          : '',
    );
    setPasswordError(problem === 'password' ? i18n.t('SETTINGS.ACCOUNTS_PASSWORD_REQUIRED') : '');
    if (problem) {
      return;
    }
    if (ongoingCallAccountId() != null) {
      showToast({ message: i18n.t('SETTINGS.ACCOUNTS_CALL') });
      return;
    }

    setSubmitting(true);
    let handedOff = releasedPush;
    try {
      if (currentUser && currentHeaders) {
        dispatch(
          upsertSession({
            user: publicUser(currentUser),
            headers: currentHeaders,
            status: 'active',
            otherSessions: [],
          }),
        );
      }

      if (pushToken && currentHeaders && !handedOff) {
        await dispatch(settingsActions.removeDevice({ pushToken }))
          .unwrap()
          .catch(() => undefined);
        handedOff = true;
      }

      const result = await dispatch(
        authActions.login({
          email: email.trim(),
          password,
          keepSession: true,
          confirmSessionReplacement: confirmReplacement,
        }),
      ).unwrap();

      if ('session_conflict' in result) {
        const web = result.disconnects_web;
        Alert.alert(
          i18n.t(
            web
              ? 'SETTINGS.ACCOUNTS_CONFLICT_WEB_TITLE'
              : 'SETTINGS.ACCOUNTS_CONFLICT_DEVICE_TITLE',
          ),
          i18n.t(web ? 'SETTINGS.ACCOUNTS_CONFLICT_WEB' : 'SETTINGS.ACCOUNTS_CONFLICT_DEVICE'),
          [
            {
              text: i18n.t('SETTINGS.LOGOUT_CANCEL'),
              style: 'cancel',
              onPress: restorePush,
            },
            {
              text: i18n.t('SETTINGS.ACCOUNTS_CONFLICT_CONTINUE'),
              onPress: () => {
                void enter(true, handedOff);
              },
            },
          ],
        );
        return;
      }

      if ('mfa_setup_required' in result) {
        dispatch(clearMfaToken());
        restorePush();
        showMfaSetupRequiredAlert(installationUrl);
        return;
      }

      if ('mfa_required' in result) {
        dispatch(clearMfaToken());
        restorePush();
        showToast({ message: i18n.t('SETTINGS.ACCOUNTS_MFA') });
        return;
      }

      clearScopedData(dispatch);
      void dispatch(authActions.getProfile());
      void dispatch(settingsActions.saveDeviceDetails());
      const renewed = savedSessions.some(
        session => session.user.email.toLowerCase() === email.trim().toLowerCase(),
      );
      showToast({
        message: i18n.t(renewed ? 'SETTINGS.ACCOUNTS_RENEWED' : 'SETTINGS.ACCOUNTS_ADDED'),
      });
      setEmail('');
      setPassword('');
      setShowPassword(false);
      navigation.goBack();
    } catch (failure) {
      restorePush();
      showRequestFailure(failure, i18n.t('SETTINGS.ACCOUNTS_LOGIN_FAILED'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SettingsSubpage
      title={i18n.t(renewing ? 'SETTINGS.ACCOUNTS_RELOGIN' : 'SETTINGS.ACCOUNTS_ADD')}>
      {renewing ? (
        <View style={tailwind.style('px-4 pb-4 items-center')}>
          <AccountMark
            name={renewing.user.name || renewing.user.email}
            image={renewing.user.thumbnail || renewing.user.avatar_url}
            size={56}
          />
          <Text style={[tailwind.style('mt-3 text-base font-inter-medium-24'), { color: ink }]}>
            {i18n.t('SETTINGS.ACCOUNTS_RELOGIN_ACCOUNT', {
              name: renewing.user.name || renewing.user.email,
            })}
          </Text>
          <Text style={[tailwind.style('mt-1 text-sm text-center'), { color: muted }]}>
            {i18n.t('SETTINGS.ACCOUNTS_OTHERS_STAY')}
          </Text>
        </View>
      ) : (
        <Text style={[tailwind.style('px-4 pb-3 text-sm'), { color: muted }]}>
          {i18n.t('SETTINGS.ACCOUNTS_ADD_HINT')}
        </Text>
      )}
      <ViewCard>
        <ProfileField
          testID="add-account-email"
          label={i18n.t('SETTINGS.EMAIL')}
          placeholder={i18n.t('SETTINGS.ACCOUNTS_EMAIL_PLACEHOLDER')}
          value={email}
          error={emailError}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          onChangeText={setEmail}
        />
        <ProfileField
          testID="add-account-password"
          label={i18n.t('SETTINGS.ACCOUNTS_PASSWORD')}
          value={password}
          error={passwordError}
          isLast
          secureTextEntry={!showPassword}
          autoComplete="password"
          textContentType="password"
          onChangeText={setPassword}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t(
                showPassword
                  ? 'SETTINGS.ACCOUNTS_HIDE_PASSWORD'
                  : 'SETTINGS.ACCOUNTS_SHOW_PASSWORD',
              )}
              hitSlop={8}
              onPress={() => setShowPassword(current => !current)}
              style={tailwind.style('w-9 h-9 items-center justify-center')}>
              <Icon size={20} icon={showPassword ? <EyeIcon /> : <EyeSlash />} />
            </Pressable>
          }
        />
      </ViewCard>
      <View style={tailwind.style('mx-4 mt-6')}>
        <Button
          testID="add-account-submit"
          text={i18n.t('LOGIN.LOGIN')}
          disabled={submitting}
          isLoading={submitting}
          handlePress={() => {
            void enter(false, false);
          }}
        />
      </View>
    </SettingsSubpage>
  );
};

const ViewCard = ({ children }: { children: React.ReactNode }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>{children}</View>
  );
};

export default AddAccountScreen;
