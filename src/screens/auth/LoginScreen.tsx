import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import AnimatedReanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { EMAIL_REGEX } from '@/constants';
import { EyeIcon, EyeSlash, LockKeyholeIcon, MailIcon } from '@/svg-icons';
import { tailwind } from '@/theme';
import i18n from '@/i18n';
import { clearAuthError, resetAuth } from '@/store/auth/authSlice';
import { authActions } from '@/store/auth/authActions';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectIsLoggingIn, selectAuthError } from '@/store/auth/authSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { selectInstallationUrl } from '@/store/settings/settingsSelectors';
import { useHaptic } from '@/utils';
import { openURL } from '@/utils/urlUtils';

import { AUTH_INPUT_ICON_COLOR, AuthInput, PasswordToggle } from './components/AuthInput';
import { LoginPrimaryButton } from './components/LoginPrimaryButton';
import { LoginTopGradient } from './components/LoginTopGradient';
import { showMfaSetupRequiredAlert } from './utils/mfaSetupRequiredAlert';
import { saveCredentialsForBiometric } from './utils/biometricLoginStorage';

type FormData = {
  email: string;
  password: string;
};

const defaultInstallationUrl =
  process.env.EXPO_PUBLIC_CHATWOOT_BASE_URL?.trim() || 'https://app.chatwoot.com';

const DEV_MOCK_EMAIL = 'teste@gmail.com';
const DEV_MOCK_PASSWORD = '1234';

const TERMS_URL =
  process.env.EXPO_PUBLIC_TERMS_URL?.trim() || 'https://cria.chat/termos-de-uso';
const PRIVACY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || 'https://cria.chat/politica-de-privacidade';

function isDevMockLogin(email: string, password: string): boolean {
  return (
    __DEV__ &&
    email.trim().toLowerCase() === DEV_MOCK_EMAIL &&
    password === DEV_MOCK_PASSWORD
  );
}

const LoginScreen = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [showPassword, setShowPassword] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loginSubmitError, setLoginSubmitError] = useState(false);

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const shakeX = useSharedValue(0);
  const blockEnter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  const successHaptic = useHaptic('success');
  const isLoggingIn = useAppSelector(selectIsLoggingIn);
  const authError = useAppSelector(selectAuthError);
  const installationUrl = useAppSelector(selectInstallationUrl);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { email: '', password: '' },
  });

  const emailValue = useWatch({ control, name: 'email' });
  const passwordValue = useWatch({ control, name: 'password' });

  const isFormValid =
    isDevMockLogin(emailValue ?? '', passwordValue ?? '') ||
    (EMAIL_REGEX.test(emailValue?.trim() ?? '') && (passwordValue?.length ?? 0) >= 6);

  const showCredentialsError = loginSubmitError || Boolean(authError);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const runEntryAnimation = useCallback(() => {
    if (reduceMotion) {
      blockEnter.setValue(1);
      return;
    }
    Animated.timing(blockEnter, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [blockEnter, reduceMotion]);

  const runShake = useCallback(() => {
    if (reduceMotion) {
      return;
    }
    shakeX.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  }, [reduceMotion, shakeX]);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    runEntryAnimation();
  }, [runEntryAnimation]);

  useEffect(() => {
    dispatch(resetAuth());
    void dispatch(settingsActions.setInstallationUrl(defaultInstallationUrl));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  useEffect(() => {
    if (authError) {
      setLoginSubmitError(true);
      runShake();
    }
  }, [authError, runShake]);

  const completeLoginSuccess = useCallback(
    async (email: string, password: string) => {
      setLoginSubmitError(false);
      dispatch(clearAuthError());
      successHaptic?.();
      await saveCredentialsForBiometric(email, password);
    },
    [dispatch, successHaptic],
  );

  const performLogin = useCallback(
    async (data: FormData) => {
      const { email, password } = data;

      if (isDevMockLogin(email, password)) {
        setLoginSubmitError(false);
        dispatch(clearAuthError());
        successHaptic?.();
        navigation.navigate('LoginPreview' as never);
        return;
      }

      dispatch(resetAuth());

      try {
        const result = await dispatch(authActions.login({ email, password })).unwrap();

        if ('mfa_setup_required' in result) {
          showMfaSetupRequiredAlert(installationUrl);
          return;
        }

        if ('mfa_required' in result && result.mfa_required) {
          navigation.navigate('MFAScreen' as never);
          return;
        }

        await completeLoginSuccess(email, password);
      } catch {
        setLoginSubmitError(true);
        runShake();
      }
    },
    [completeLoginSuccess, dispatch, installationUrl, navigation, runShake, successHaptic],
  );

  const onSubmit = (data: FormData) => {
    void performLogin(data);
  };

  const handleEnterPress = () => {
    const email = emailValue ?? '';
    const password = passwordValue ?? '';
    if (isDevMockLogin(email, password)) {
      void performLogin({ email, password });
      return;
    }
    handleSubmit(onSubmit)();
  };

  const blockAnimatedStyle = {
    opacity: blockEnter,
    transform: [
      {
        translateY: blockEnter.interpolate({
          inputRange: [0, 1],
          outputRange: [reduceMotion ? 0 : 8, 0],
        }),
      },
    ],
  };

  const gradientHeight = windowHeight * 0.52;
  const scrollMinHeight = windowHeight - insets.top - insets.bottom;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#FFFFFF',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <LoginTopGradient height={gradientHeight} />

      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
        style={tailwind.style('flex-1')}
        contentContainerStyle={{
          minHeight: scrollMinHeight,
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingBottom: 72,
        }}>
        <Animated.View
          style={[
            {
              width: '100%',
              maxWidth: 400,
              alignSelf: 'center',
              alignItems: 'center',
            },
            blockAnimatedStyle,
          ]}>
          <Image
            source={require('@/assets/images/PNG/Logo/cria.chat - Logo horizontal Preto.png')}
            style={{ height: 44, width: 200, maxWidth: '100%' }}
            resizeMode="contain"
            accessibilityLabel="cria.chat"
          />

          <Text
            style={{
              marginTop: 24,
              fontSize: 28,
              lineHeight: 34,
              fontFamily: 'Inter-600-20',
              color: '#0C0C0C',
              letterSpacing: -0.56,
              textAlign: 'center',
            }}>
            {i18n.t('LOGIN.TITLE')}
          </Text>

          <Text
            style={{
              marginTop: 8,
              fontSize: 16,
              lineHeight: 22,
              color: '#5C5C5C',
              textAlign: 'center',
              maxWidth: 320,
            }}>
            {i18n.t('LOGIN.SUBTITLE')}
          </Text>

          <View style={{ width: '100%', marginTop: 32 }}>
            <Controller
              control={control}
              name="email"
              rules={{
                required: i18n.t('LOGIN.EMAIL_REQUIRED'),
                pattern: {
                  value: EMAIL_REGEX,
                  message: i18n.t('LOGIN.EMAIL_ERROR'),
                },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <AuthInput
                  ref={emailRef}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={text => {
                    onChange(text);
                    if (loginSubmitError) {
                      setLoginSubmitError(false);
                    }
                    if (authError) {
                      dispatch(clearAuthError());
                    }
                  }}
                  placeholder="Digite seu e-mail"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  hasError={Boolean(errors.email)}
                  errorMessage={errors.email?.message}
                  leftIcon={
                    <MailIcon stroke={AUTH_INPUT_ICON_COLOR} strokeWidth={1.5} />
                  }
                />
              )}
            />

            <View style={{ height: 12 }} />

            <Controller
              control={control}
              name="password"
              rules={{
                required: i18n.t('LOGIN.PASSWORD_REQUIRED'),
                validate: value => {
                  if (isDevMockLogin(emailValue ?? '', value)) {
                    return true;
                  }
                  return (value?.length ?? 0) >= 6 || i18n.t('LOGIN.PASSWORD_ERROR');
                },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <AuthInput
                  ref={passwordRef}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={text => {
                    onChange(text);
                    if (loginSubmitError) {
                      setLoginSubmitError(false);
                    }
                    if (authError) {
                      dispatch(clearAuthError());
                    }
                  }}
                  placeholder="Sua senha"
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={() => {
                    if (isFormValid) {
                      handleEnterPress();
                    }
                  }}
                  hasError={Boolean(errors.password) || showCredentialsError}
                  errorMessage={
                    errors.password?.message ??
                    (showCredentialsError ? i18n.t('LOGIN.LOGIN_ERROR') : undefined)
                  }
                  leftIcon={
                    <LockKeyholeIcon stroke={AUTH_INPUT_ICON_COLOR} />
                  }
                  rightAccessory={
                    <PasswordToggle
                      showPassword={showPassword}
                      onToggle={() => setShowPassword(current => !current)}
                      icon={<EyeIcon />}
                      hiddenIcon={<EyeSlash />}
                    />
                  }
                />
              )}
            />

            <View style={{ height: 20 }} />

            <AnimatedReanimated.View style={shakeStyle}>
              <LoginPrimaryButton
                label={i18n.t('LOGIN.LOGIN')}
                disabled={!isFormValid}
                isLoading={isLoggingIn}
                reduceMotion={reduceMotion}
                onPress={handleEnterPress}
              />
            </AnimatedReanimated.View>
          </View>
        </Animated.View>
      </KeyboardAwareScrollView>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: Math.max(insets.bottom, 8),
          paddingHorizontal: 24,
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
        }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}>
          <Pressable
            onPress={() => void openURL({ URL: TERMS_URL })}
            accessibilityRole="link"
            accessibilityLabel={i18n.t('LOGIN.FOOTER_TERMS')}
            hitSlop={8}
            style={{ paddingVertical: 10, paddingHorizontal: 4 }}>
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#083F3A' }}>
              {i18n.t('LOGIN.FOOTER_TERMS')}
            </Text>
          </Pressable>
          <Text style={{ fontSize: 12, lineHeight: 16, color: '#767676' }}>·</Text>
          <Pressable
            onPress={() => void openURL({ URL: PRIVACY_URL })}
            accessibilityRole="link"
            accessibilityLabel={i18n.t('LOGIN.FOOTER_PRIVACY')}
            hitSlop={8}
            style={{ paddingVertical: 10, paddingHorizontal: 4 }}>
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#083F3A' }}>
              {i18n.t('LOGIN.FOOTER_PRIVACY')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export default LoginScreen;