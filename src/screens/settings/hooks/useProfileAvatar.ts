import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import i18n from 'i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { authActions } from '@/store/auth/authActions';
import {
  pickProfilePhotoFromCamera,
  pickProfilePhotoFromLibrary,
} from '@/utils/profileAvatarPicker';
import { showToast } from '@/utils/toastUtils';

export function useProfileAvatar(avatarUrl?: string) {
  const dispatch = useAppDispatch();
  const isUpdating = useAppSelector(state => state.auth.uiFlags.isUpdatingProfileAvatar);
  const [localPreviewUri, setLocalPreviewUri] = useState<string | null>(null);

  const displayAvatarUrl = localPreviewUri ?? avatarUrl;

  const uploadPhoto = useCallback(
    async (source: 'camera' | 'library') => {
      const asset =
        source === 'camera'
          ? await pickProfilePhotoFromCamera()
          : await pickProfilePhotoFromLibrary();
      if (!asset) {
        return;
      }
      setLocalPreviewUri(asset.uri);
      const result = await dispatch(authActions.updateProfileAvatar(asset));
      if (authActions.updateProfileAvatar.fulfilled.match(result)) {
        setLocalPreviewUri(null);
        showToast({ message: i18n.t('SETTINGS.PROFILE_PICTURE_SUCCESS') });
        return;
      }
      setLocalPreviewUri(null);
      showToast({ message: i18n.t('SETTINGS.PROFILE_PICTURE_ERROR') });
    },
    [dispatch],
  );

  const removePhoto = useCallback(async () => {
    const result = await dispatch(authActions.deleteProfileAvatar());
    if (authActions.deleteProfileAvatar.fulfilled.match(result)) {
      setLocalPreviewUri(null);
      showToast({ message: i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE_SUCCESS') });
      return;
    }
    showToast({ message: i18n.t('SETTINGS.PROFILE_PICTURE_ERROR') });
  }, [dispatch]);

  const confirmRemovePhoto = useCallback(() => {
    Alert.alert(
      i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE_TITLE'),
      i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE_MESSAGE'),
      [
        { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
        {
          text: i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE'),
          style: 'destructive',
          onPress: () => {
            void removePhoto();
          },
        },
      ],
    );
  }, [removePhoto]);

  const openPhotoOptions = useCallback(() => {
    if (isUpdating) {
      return;
    }
    const hasAvatar = Boolean(displayAvatarUrl);
    Alert.alert(i18n.t('SETTINGS.PROFILE_PICTURE_TITLE'), undefined, [
      {
        text: i18n.t('SETTINGS.PROFILE_PICTURE_CAMERA'),
        onPress: () => {
          void uploadPhoto('camera');
        },
      },
      {
        text: i18n.t('SETTINGS.PROFILE_PICTURE_LIBRARY'),
        onPress: () => {
          void uploadPhoto('library');
        },
      },
      ...(hasAvatar
        ? [
            {
              text: i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE'),
              style: 'destructive' as const,
              onPress: confirmRemovePhoto,
            },
          ]
        : []),
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
    ]);
  }, [confirmRemovePhoto, displayAvatarUrl, isUpdating, uploadPhoto]);

  return {
    displayAvatarUrl,
    isUpdatingAvatar: isUpdating,
    openPhotoOptions,
  };
}