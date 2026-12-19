import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import i18n from 'i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { authActions } from '@/store/auth/authActions';
import type { ProfileAvatarFile } from '@/store/auth/authTypes';
import {
  pickProfilePhotoFromCamera,
  pickProfilePhotoFromLibrary,
} from '@/utils/profileAvatarPicker';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

type ProfileAvatarOptions = {
  deferUpload?: boolean;
};

export function useProfileAvatar(avatarUrl?: string, options?: ProfileAvatarOptions) {
  const deferUpload = options?.deferUpload ?? false;
  const dispatch = useAppDispatch();
  const isUpdating = useAppSelector(state => state.auth.uiFlags.isUpdatingProfileAvatar);
  const [localPreviewUri, setLocalPreviewUri] = useState<string | null>(null);
  const [stagedAvatar, setStagedAvatar] = useState<ProfileAvatarFile | null>(null);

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
      if (deferUpload) {
        setStagedAvatar(asset);
        return;
      }
      const result = await dispatch(authActions.updateProfileAvatar(asset));
      if (authActions.updateProfileAvatar.fulfilled.match(result)) {
        setLocalPreviewUri(null);
        showToast({ message: i18n.t('SETTINGS.PROFILE_PICTURE_SUCCESS') });
        return;
      }
      setLocalPreviewUri(null);
      showRequestFailure(result.payload, i18n.t('SETTINGS.PROFILE_PICTURE_ERROR'));
    },
    [deferUpload, dispatch],
  );

  const discardStagedPhoto = useCallback(() => {
    setStagedAvatar(null);
    setLocalPreviewUri(null);
  }, []);

  const removePhoto = useCallback(async () => {
    if (stagedAvatar) {
      discardStagedPhoto();
      return;
    }
    const result = await dispatch(authActions.deleteProfileAvatar());
    if (authActions.deleteProfileAvatar.fulfilled.match(result)) {
      setLocalPreviewUri(null);
      showToast({ message: i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE_SUCCESS') });
      return;
    }
    showRequestFailure(result.payload, i18n.t('SETTINGS.PROFILE_PICTURE_ERROR'));
  }, [discardStagedPhoto, dispatch, stagedAvatar]);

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
    const discardLabel = stagedAvatar
      ? i18n.t('SETTINGS.PROFILE_PICTURE_DISCARD')
      : i18n.t('SETTINGS.PROFILE_PICTURE_REMOVE');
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
              text: discardLabel,
              style: 'destructive' as const,
              onPress: stagedAvatar ? discardStagedPhoto : confirmRemovePhoto,
            },
          ]
        : []),
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
    ]);
  }, [
    confirmRemovePhoto,
    discardStagedPhoto,
    displayAvatarUrl,
    isUpdating,
    stagedAvatar,
    uploadPhoto,
  ]);

  return {
    displayAvatarUrl,
    isUpdatingAvatar: isUpdating,
    openPhotoOptions,
    stagedAvatar,
    clearStagedAvatar: discardStagedPhoto,
  };
}
