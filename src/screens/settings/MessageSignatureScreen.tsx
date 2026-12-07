import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

import { Button } from '@/components-next';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from 'i18n';
import { authActions } from '@/store/auth/authActions';
import { selectIsUpdatingProfile, selectUser } from '@/store/auth/authSelectors';
import { showToast } from '@/utils/toastUtils';

import { SettingsSubpage } from './components/SettingsSubpage';

const SIGNATURE_MIN_HEIGHT = 140;

const MessageSignatureScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const isUpdating = useAppSelector(selectIsUpdatingProfile);
  const [signature, setSignature] = useState(user?.message_signature ?? '');

  const onSave = async () => {
    const result = await dispatch(
      authActions.updateProfile({
        profile: { message_signature: signature },
      }),
    );
    if (!authActions.updateProfile.fulfilled.match(result)) {
      return;
    }
    showToast({ message: i18n.t('SETTINGS.SIGNATURE_UPDATED') });
    navigation.goBack();
  };

  return (
    <SettingsSubpage title={i18n.t('SETTINGS.MESSAGE_SIGNATURE')}>
      <Animated.Text style={tailwind.style('px-5 pb-3 text-sm text-gray-700')}>
        {i18n.t('SETTINGS.SIGNATURE_NOTE')}
      </Animated.Text>
      <View style={tailwind.style('mx-4 rounded-[13px] bg-white px-4 py-3')}>
        <TextInput
          multiline
          underlineColorAndroid="transparent"
          value={signature}
          onChangeText={setSignature}
          testID="signature-input"
          placeholder={i18n.t('SETTINGS.SIGNATURE_PLACEHOLDER')}
          placeholderTextColor={tailwind.color('text-gray-700')}
          textAlignVertical="top"
          style={[
            tailwind.style('text-base font-inter-normal-20 text-gray-950', {
              minHeight: SIGNATURE_MIN_HEIGHT,
            }),
            Platform.OS === 'android' ? { includeFontPadding: false } : null,
          ]}
        />
      </View>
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

export default MessageSignatureScreen;
