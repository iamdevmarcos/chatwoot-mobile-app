import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

import { Button } from '@/components-next';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from 'i18n';
import { authActions } from '@/store/auth/authActions';
import { selectIsUpdatingProfile, selectUser } from '@/store/auth/authSelectors';
import { showToast } from '@/utils/toastUtils';

import { ProfileField } from './components/ProfileField';
import { SettingsSubpage } from './components/SettingsSubpage';
import { UserAvatar } from './components/UserAvatar';
import { useProfileAvatar } from './hooks/useProfileAvatar';
import { useSignOut } from './hooks/useSignOut';
import { validateProfile } from './profileForm';

const EditProfileScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const isUpdating = useAppSelector(selectIsUpdatingProfile);
  const { signOut } = useSignOut();
  const pageBackground = 'bg-gray-50';
  const { displayAvatarUrl, isUpdatingAvatar, openPhotoOptions, stagedAvatar, clearStagedAvatar } =
    useProfileAvatar(user?.avatar_url, { deferUpload: true });

  const [name, setName] = useState(user?.name ?? '');
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');

  const onSave = async () => {
    const fieldError = validateProfile({ name, email });
    setNameError(fieldError === 'name' ? i18n.t('SETTINGS.NAME_REQUIRED') : '');
    setEmailError(fieldError === 'email' ? i18n.t('SETTINGS.EMAIL_INVALID') : '');
    if (fieldError) {
      return;
    }

    const nextEmail = email.trim();
    const emailChanged = nextEmail !== (user?.email ?? '');
    const result = await dispatch(
      authActions.updateProfile({
        profile: {
          name: name.trim(),
          display_name: displayName.trim(),
          email: nextEmail,
        },
        avatar: stagedAvatar ?? undefined,
      }),
    );
    if (!authActions.updateProfile.fulfilled.match(result)) {
      return;
    }
    clearStagedAvatar();
    if (emailChanged) {
      const result = await signOut({ whenOffline: 'drop' });
      if (result === 'switched') {
        navigation.goBack();
        return;
      }
      showToast({ message: i18n.t('SETTINGS.EMAIL_CHANGED') });
      return;
    }
    showToast({ message: i18n.t('SETTINGS.PROFILE_UPDATED') });
    navigation.goBack();
  };

  return (
    <SettingsSubpage title={i18n.t('SETTINGS.EDIT_PROFILE')}>
      <View style={tailwind.style('items-center pt-2 pb-6')}>
        <UserAvatar
          src={displayAvatarUrl}
          name={name}
          parentsBackground={pageBackground}
          onPress={openPhotoOptions}
          isUpdating={isUpdatingAvatar || isUpdating}
        />
      </View>
      <Animated.View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>
        <ProfileField
          testID="profile-name"
          label={i18n.t('SETTINGS.NAME')}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          error={nameError}
        />
        <ProfileField
          label={i18n.t('SETTINGS.DISPLAY_NAME')}
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          placeholder={i18n.t('SETTINGS.DISPLAY_NAME_HINT')}
        />
        <ProfileField
          testID="profile-email"
          label={i18n.t('SETTINGS.EMAIL')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          error={emailError}
          isLast
        />
      </Animated.View>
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

export default EditProfileScreen;
