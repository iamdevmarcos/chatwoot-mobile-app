import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

import { Button } from '@/components-next';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from 'i18n';
import { authActions } from '@/store/auth/authActions';
import {
  selectIsUpdatingPassword,
  selectResetPasswordLoading,
  selectUser,
} from '@/store/auth/authSelectors';
import { showToast } from '@/utils/toastUtils';

import { ProfileField } from './components/ProfileField';
import { SettingsSubpage } from './components/SettingsSubpage';
import { validatePassword, type PasswordFieldError } from './profileForm';

const fieldMessage = (error: PasswordFieldError | null, field: PasswordFieldError) => {
  if (error !== field) {
    return '';
  }
  if (field === 'current') {
    return i18n.t('SETTINGS.PASSWORD_CURRENT_REQUIRED');
  }
  if (field === 'password') {
    return i18n.t('SETTINGS.PASSWORD_INVALID');
  }
  return i18n.t('SETTINGS.PASSWORD_MISMATCH');
};

const ChangePasswordScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const isUpdating = useAppSelector(selectIsUpdatingPassword);
  const isSendingReset = useAppSelector(selectResetPasswordLoading);
  const email = useAppSelector(selectUser)?.email ?? '';
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState<PasswordFieldError | null>(null);

  const onSave = async () => {
    const fieldError = validatePassword({ currentPassword, password, passwordConfirmation });
    setError(fieldError);
    if (fieldError) {
      return;
    }
    const result = await dispatch(
      authActions.updatePassword({
        profile: {
          current_password: currentPassword,
          password,
          password_confirmation: passwordConfirmation,
        },
      }),
    );
    if (!authActions.updatePassword.fulfilled.match(result)) {
      return;
    }
    showToast({ message: i18n.t('SETTINGS.PASSWORD_UPDATED') });
    navigation.goBack();
  };

  const sendResetLink = async () => {
    try {
      await dispatch(authActions.resetPassword({ email })).unwrap();
      showToast({ message: i18n.t('FORGOT_PASSWORD.API_SUCCESS') });
    } catch {
      return;
    }
  };

  const confirmResetLink = () => {
    if (!email || isSendingReset) {
      return;
    }
    Alert.alert(
      i18n.t('SETTINGS.FORGOT_CURRENT_PASSWORD_TITLE'),
      i18n.t('SETTINGS.FORGOT_CURRENT_PASSWORD_MESSAGE', { email }),
      [
        { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
        {
          text: i18n.t('SETTINGS.SEND_RESET_LINK'),
          onPress: () => {
            void sendResetLink();
          },
        },
      ],
    );
  };

  return (
    <SettingsSubpage title={i18n.t('SETTINGS.CHANGE_PASSWORD')}>
      <Animated.Text style={tailwind.style('px-5 pb-3 text-sm text-gray-700')}>
        {i18n.t('SETTINGS.PASSWORD_RULES')}
      </Animated.Text>
      <Animated.View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>
        <ProfileField
          label={i18n.t('SETTINGS.CURRENT_PASSWORD')}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoCapitalize="none"
          error={fieldMessage(error, 'current')}
        />
        <ProfileField
          label={i18n.t('SETTINGS.NEW_PASSWORD')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          error={fieldMessage(error, 'password')}
        />
        <ProfileField
          label={i18n.t('SETTINGS.CONFIRM_PASSWORD')}
          value={passwordConfirmation}
          onChangeText={setPasswordConfirmation}
          secureTextEntry
          autoCapitalize="none"
          error={fieldMessage(error, 'confirmation')}
          isLast
        />
      </Animated.View>
      {email ? (
        <Pressable
          accessibilityRole="button"
          disabled={isSendingReset}
          onPress={confirmResetLink}
          style={tailwind.style('mx-5 mt-4', isSendingReset ? 'opacity-50' : '')}>
          <Animated.Text style={tailwind.style('text-base font-inter-420-20 text-blue-800')}>
            {i18n.t('SETTINGS.FORGOT_CURRENT_PASSWORD')}
          </Animated.Text>
        </Pressable>
      ) : null}
      <View style={tailwind.style('mx-4 mt-6')}>
        <Button
          text={i18n.t('SETTINGS.SAVE')}
          handlePress={() => {
            void onSave();
          }}
          disabled={isUpdating}
          isLoading={isUpdating}
        />
      </View>
    </SettingsSubpage>
  );
};

export default ChangePasswordScreen;
